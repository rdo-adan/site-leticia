import { NextResponse } from "next/server";
import { z } from "zod";
import { type AiBodyAnalysisResult } from "@/lib/anamnesis-schema";
import {
  buildAnthropometricResult,
  confidenceFromInputs,
  describeFatDistribution,
  describePhotoMeasurement,
  estimateBodyComposition,
  PHOTO_ANALYSIS_DISCLAIMER,
} from "@/lib/body-photo-estimates";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { createServerSupabase } from "@/lib/supabase/server";

const photoItemSchema = z.object({
  category: z.enum(["photo_front", "photo_side", "photo_back"]),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  base64: z.string().min(40).max(8_000_000),
});

const analyzeBodySchema = z.object({
  biologicalSex: z.enum(["female", "male"]),
  ageYears: z.number().min(12).max(100),
  weightKg: z.number().min(25).max(350),
  heightCm: z.number().min(110).max(235),
  waistCm: z.number().nullable().optional(),
  hipCm: z.number().nullable().optional(),
  neckCm: z.number().nullable().optional(),
  // Medidas da silhueta calculadas no navegador (MediaPipe); a foto não é usada para isso no servidor.
  photoMeasurement: z
    .object({
      waistCm: z.number().min(0).max(300).nullable(),
      hipCm: z.number().min(0).max(300).nullable(),
      warnings: z.array(z.string().max(300)).max(8),
    })
    .nullable()
    .optional(),
  photos: z.array(photoItemSchema).min(1).max(3),
});

export async function POST(request: Request) {
  const rl = checkRateLimit("photo-analyze", getClientIp(request), 12, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Limite de análises por minuto atingido. Aguarde instantes." },
      { status: 429 }
    );
  }

  // Segurança: com Supabase ativo, só pacientes logados podem usar a análise
  // (evita que qualquer pessoa na internet gaste a cota paga do Gemini).
  const supabase = await createServerSupabase();
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json(
        { ok: false, error: "Faça login para usar a análise de fotos." },
        { status: 401 }
      );
    }
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Corpo JSON inválido." },
      { status: 400 }
    );
  }

  const parsed = analyzeBodySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Informe peso, altura, idade, sexo biológico e ao menos 1 foto corporal válida.",
      },
      { status: 400 }
    );
  }

  const input = {
    ...parsed.data,
    photoWaistCm: parsed.data.photoMeasurement?.waistCm ?? null,
    photoHipCm: parsed.data.photoMeasurement?.hipCm ?? null,
  };
  const photoMeasurement = parsed.data.photoMeasurement ?? null;
  const categories = input.photos.map((p) => p.category);
  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  // Privacidade (LGPD art. 11 — dado de saúde/imagem corporal é dado sensível):
  // - No plano gratuito da API Gemini o Google pode usar o conteúdo enviado para
  //   melhorar produtos. Fotos corporais só vão para a IA com plano pago
  //   confirmado (GEMINI_PAID_TIER=true).
  // - Menores de 18 anos: fotos não são enviadas para IA de terceiros; ficam só
  //   para a leitura da nutricionista.
  const paidTier = process.env.GEMINI_PAID_TIER?.trim() === "true";
  const isMinor = input.ageYears < 18;

  if (!geminiKey || !paidTier || isMinor) {
    return NextResponse.json({
      ok: true,
      analysis: buildAnthropometricResult(
        input,
        categories,
        isMinor
          ? "Paciente menor de 18 anos: as fotos não são enviadas para IA e ficam apenas para a avaliação da Dra. Letícia."
          : undefined,
        photoMeasurement
      ),
    });
  }

  const model = process.env.GEMINI_VISION_MODEL?.trim() || "gemini-2.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const prompt = `Você é um assistente técnico que apoia a nutricionista Dra. Letícia Cabeça (CRN-7 20308) numa avaliação nutricional online.
Você receberá até 3 fotos corporais (frontal, lateral, posterior) de um(a) paciente adulto(a) (${
    input.biologicalSex === "female" ? "sexo feminino" : "sexo masculino"
  }, ${input.ageYears} anos).

Sua tarefa é SOMENTE:
1. Checar a qualidade de cada foto para avaliação antropométrica: corpo inteiro no quadro (cabeça aos pés), câmera na altura da cintura e sem inclinação, roupa justa ou de banho, braços levemente afastados do tronco, pés alinhados, fundo neutro, iluminação uniforme, sem filtros. Liste problemas objetivos e curtos.
2. Descrever qualitativamente onde parece haver maior concentração de gordura (ex.: abdominal/central, quadril e coxas, distribuída), sem números.
3. Observar postura e simetria aparentes (ex.: ombros desnivelados, anteriorização da cabeça), sem diagnosticar.

Regras obrigatórias:
- NÃO estime percentual de gordura, peso, nem centímetros de qualquer circunferência: uma foto sem escala calibrada não permite medida confiável. Os números são calculados à parte com fita métrica.
- Linguagem técnica, respeitosa e sem julgamento estético. Não comente atratividade.
- Se a imagem não for uma foto corporal adequada, marque usable=false e explique em issues.
- Responda em português do Brasil, APENAS com JSON neste formato:
{
  "photoQuality": [{ "angle": "photo_front" | "photo_side" | "photo_back", "usable": boolean, "issues": string[] }],
  "visualDistribution": string,
  "postureAndSymmetryNotes": string,
  "clinicalObservations": string[]
}`;

  const aiSchema = z.object({
    photoQuality: z
      .array(
        z.object({
          angle: z.enum(["photo_front", "photo_side", "photo_back"]),
          usable: z.boolean(),
          issues: z.array(z.string().max(200)).max(5).default([]),
        })
      )
      .max(3)
      .default([]),
    visualDistribution: z.string().max(300).default(""),
    postureAndSymmetryNotes: z.string().max(800).default(""),
    clinicalObservations: z.array(z.string().max(400)).max(4).default([]),
  });

  try {
    const parts: Array<
      | { text: string }
      | { inline_data: { mime_type: string; data: string } }
    > = [{ text: prompt }];

    for (const photo of input.photos) {
      parts.push({ text: `Ângulo da imagem: ${photo.category}` });
      parts.push({
        inline_data: { mime_type: photo.mimeType, data: photo.base64 },
      });
    }

    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // Chave no cabeçalho (não na URL) para não aparecer em logs de proxy.
        "x-goog-api-key": geminiKey,
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: "application/json",
        },
      }),
      signal: AbortSignal.timeout(30_000),
    });

    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) throw new Error("Resposta vazia");

    const ai = aiSchema.parse(JSON.parse(rawText));

    // Só considera ângulos que de fato foram enviados.
    const photoQuality = ai.photoQuality.filter((q) =>
      categories.includes(q.angle)
    );
    const usableCount = photoQuality.filter((q) => q.usable).length;

    const est = estimateBodyComposition(input);
    const tapeDistribution = describeFatDistribution(est, input.biologicalSex);
    const observations = [
      `Faixa estimada de gordura corporal: ${est.bodyFatMin}% a ${est.bodyFatMax}% (método: ${est.methodLabel}).`,
      ...ai.clinicalObservations,
    ];
    const photoObs = describePhotoMeasurement(photoMeasurement, input);
    if (photoObs) observations.splice(1, 0, photoObs);
    const badPhotos = photoQuality.filter((q) => !q.usable);
    if (badPhotos.length > 0) {
      observations.push(
        `${badPhotos.length} foto(s) fora do protocolo — refaça seguindo as dicas para melhorar a leitura visual.`
      );
    }
    if (est.method === "deurenberg-bmi") {
      observations.push(
        "Para uma estimativa mais precisa, meça cintura, quadril e pescoço com fita seguindo as instruções da Etapa 1."
      );
    }

    const result: AiBodyAnalysisResult = {
      mode: "gemini-vision",
      analyzedAt: new Date().toISOString(),
      photosAnalyzedCount: input.photos.length,
      estimatedBodyFatMin: est.bodyFatMin,
      estimatedBodyFatMax: est.bodyFatMax,
      estimatedBodyFatMid: est.bodyFatMid,
      fatDistributionPattern: ai.visualDistribution
        ? `${tapeDistribution} Leitura visual: ${ai.visualDistribution}`.slice(0, 300)
        : tapeDistribution,
      estimatedWaistCm: est.waistCm,
      estimatedHipCm: est.hipCm,
      postureAndSymmetryNotes:
        ai.postureAndSymmetryNotes ||
        "Sem observações de postura nas fotos enviadas.",
      clinicalObservations: observations.slice(0, 6),
      confidenceLevel: confidenceFromInputs(est, usableCount),
      disclaimer: PHOTO_ANALYSIS_DISCLAIMER,
      method: est.method,
      methodLabel: est.methodLabel,
      photoQuality,
      photoMeasurement,
    };

    return NextResponse.json({ ok: true, analysis: result });
  } catch {
    return NextResponse.json({
      ok: true,
      analysis: buildAnthropometricResult(
        input,
        categories,
        "A leitura visual por IA não respondeu agora; as fotos seguem na pasta para a Dra. Letícia.",
        photoMeasurement
      ),
    });
  }
}
