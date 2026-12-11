import { NextResponse } from "next/server";
import { z } from "zod";
import { type AiBodyAnalysisResult } from "@/lib/anamnesis-schema";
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
  photos: z.array(photoItemSchema).min(1).max(3),
});

function buildDeterministicFallback(
  input: z.infer<typeof analyzeBodySchema>
): AiBodyAnalysisResult {
  const heightM = input.heightCm / 100;
  const bmi = input.weightKg / (heightM * heightM);
  const sexFlag = input.biologicalSex === "male" ? 1 : 0;

  // Estimativa base Deurenberg (1991) calibrada por IMC + idade + sexo
  let midBf = 1.2 * bmi + 0.23 * input.ageYears - 10.8 * sexFlag - 5.4;

  // Se houver medidas de fita métrica (US Navy — Hodgdon & Beckett, convertendo cm -> polegadas), prioriza
  if (input.waistCm && input.neckCm) {
    const heightIn = input.heightCm / 2.54;
    const waistIn = input.waistCm / 2.54;
    const neckIn = input.neckCm / 2.54;
    if (input.biologicalSex === "male" && waistIn - neckIn > 2) {
      const navy =
        86.01 * Math.log10(waistIn - neckIn) -
        70.041 * Math.log10(heightIn) +
        36.76;
      if (Number.isFinite(navy) && navy >= 4 && navy <= 60) midBf = navy;
    } else if (
      input.biologicalSex === "female" &&
      input.hipCm &&
      waistIn + input.hipCm / 2.54 - neckIn > 4
    ) {
      const hipIn = input.hipCm / 2.54;
      const navy =
        163.205 * Math.log10(waistIn + hipIn - neckIn) -
        97.684 * Math.log10(heightIn) -
        78.387;
      if (Number.isFinite(navy) && navy >= 8 && navy <= 65) midBf = navy;
    }
  }

  midBf = Number(Math.max(7, Math.min(55, midBf)).toFixed(1));
  const minBf = Number(Math.max(5, midBf - 2.2).toFixed(1));
  const maxBf = Number(Math.min(60, midBf + 2.2).toFixed(1));

  // Estimativas proporcionais orientativas de cintura/quadril apenas quando o paciente não informou fita métrica
  const estimatedWaistCm =
    input.waistCm ??
    Number(
      (
        input.heightCm *
        (input.biologicalSex === "female" ? 0.44 : 0.47) *
        Math.pow(bmi / 22.5, 0.52)
      ).toFixed(1)
    );

  const estimatedHipCm =
    input.hipCm ??
    Number(
      (
        estimatedWaistCm *
        (input.biologicalSex === "female" ? 1.24 : 1.07)
      ).toFixed(1)
    );

  const fatDistributionPattern =
    input.biologicalSex === "female"
      ? estimatedWaistCm / estimatedHipCm > 0.85
        ? "Tendência central/androide (acompanhar circunferência abdominal)"
        : "Distribuição equilibrada / ginoide (padrão fisiológico feminino)"
      : estimatedWaistCm / input.heightCm >= 0.52
        ? "Tendência central/abdominal (priorizar monitoramento de cintura)"
        : "Distribuição equilibrada entre tronco e membros";

  const anglesList = input.photos
    .map((p) =>
      p.category === "photo_front"
        ? "frontal"
        : p.category === "photo_side"
          ? "lateral"
          : "posterior"
    )
    .join(", ");

  return {
    mode: "anthropometric-fallback",
    analyzedAt: new Date().toISOString(),
    photosAnalyzedCount: input.photos.length,
    estimatedBodyFatMin: minBf,
    estimatedBodyFatMax: maxBf,
    estimatedBodyFatMid: midBf,
    fatDistributionPattern,
    estimatedWaistCm,
    estimatedHipCm,
    postureAndSymmetryNotes: `Registro fotográfico arquivado na pasta do paciente (${input.photos.length} ângulo(s): ${anglesList}) pronto para comparação visual evolutiva pela Dra. Letícia.`,
    clinicalObservations: [
      `Faixa preliminar de gordura corporal estimada entre ${minBf}% e ${maxBf}% combinando altura (${input.heightCm} cm), peso (${input.weightKg} kg), idade (${input.ageYears} anos) e medidas informadas.`,
      `Cintura estimada/informada em ${estimatedWaistCm} cm e quadril em ${estimatedHipCm} cm (RCE aproximada: ${(estimatedWaistCm / input.heightCm).toFixed(2)}).`,
      "Configure GEMINI_API_KEY no .env.local (plano gratuito do Google AI Studio) para ativar a leitura visual direta das fotos corporais por Gemini Vision.",
    ],
    confidenceLevel: input.photos.length >= 2 ? "moderada" : "preliminar",
    disclaimer:
      "Estimativa automatizada de apoio ao raciocínio nutricional. Não substitui bioimpedância, adipometria ou a avaliação clínica soberana da Dra. Letícia Cabeça (CRN-7 20308).",
  };
}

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

  const input = parsed.data;
  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  if (!geminiKey) {
    return NextResponse.json({
      ok: true,
      analysis: buildDeterministicFallback(input),
    });
  }

  const model = process.env.GEMINI_VISION_MODEL?.trim() || "gemini-2.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(geminiKey)}`;

  const systemPrompt = `Você é um assistente técnico de antropometria nutricional que auxilia exclusivamente a nutricionista clínica Dra. Letícia Cabeça (CRN-7 20308).
Analise as imagens corporais fornecidas em conjunto com os dados conhecidos do paciente:
- Sexo biológico: ${input.biologicalSex === "female" ? "Feminino" : "Masculino"}
- Idade: ${input.ageYears} anos
- Altura: ${input.heightCm} cm
- Peso: ${input.weightKg} kg
- Cintura informada: ${input.waistCm ? `${input.waistCm} cm` : "não informada"}
- Quadril informado: ${input.hipCm ? `${input.hipCm} cm` : "não informado"}
- Pescoço informado: ${input.neckCm ? `${input.neckCm} cm` : "não informado"}

Retorne APENAS um JSON válido com estas chaves exatas:
{
  "estimatedBodyFatMin": number,
  "estimatedBodyFatMax": number,
  "estimatedBodyFatMid": number,
  "fatDistributionPattern": string,
  "estimatedWaistCm": number | null,
  "estimatedHipCm": number | null,
  "postureAndSymmetryNotes": string,
  "clinicalObservations": string[],
  "confidenceLevel": "alta" | "moderada" | "preliminar"
}

Regras clínicas obrigatórias:
- Use linguagem técnica, respeitosa, acolhedora e livre de julgamentos estéticos.
- Calibre estimativas de cintura/quadril proporcionalmente à altura real (${input.heightCm} cm) e ao peso (${input.weightKg} kg).
- Se as imagens não mostrarem claramente o tronco ou estiverem com roupas muito largas, reduza confidenceLevel para "preliminar" e sinalize em clinicalObservations.
- Responda em português do Brasil.`;

  try {
    const parts: Array<
      | { text: string }
      | { inline_data: { mime_type: string; data: string } }
    > = [{ text: systemPrompt }];

    for (const photo of input.photos) {
      parts.push({
        text: `Ângulo da imagem: ${photo.category}`,
      });
      parts.push({
        inline_data: {
          mime_type: photo.mimeType,
          data: photo.base64,
        },
      });
    }

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!res.ok) {
      return NextResponse.json({
        ok: true,
        analysis: buildDeterministicFallback(input),
      });
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return NextResponse.json({
        ok: true,
        analysis: buildDeterministicFallback(input),
      });
    }

    const parsedAi = JSON.parse(rawText) as Partial<AiBodyAnalysisResult>;
    const fallback = buildDeterministicFallback(input);

    const result: AiBodyAnalysisResult = {
      mode: "gemini-vision",
      analyzedAt: new Date().toISOString(),
      photosAnalyzedCount: input.photos.length,
      estimatedBodyFatMin:
        typeof parsedAi.estimatedBodyFatMin === "number"
          ? Number(parsedAi.estimatedBodyFatMin.toFixed(1))
          : fallback.estimatedBodyFatMin,
      estimatedBodyFatMax:
        typeof parsedAi.estimatedBodyFatMax === "number"
          ? Number(parsedAi.estimatedBodyFatMax.toFixed(1))
          : fallback.estimatedBodyFatMax,
      estimatedBodyFatMid:
        typeof parsedAi.estimatedBodyFatMid === "number"
          ? Number(parsedAi.estimatedBodyFatMid.toFixed(1))
          : fallback.estimatedBodyFatMid,
      fatDistributionPattern:
        parsedAi.fatDistributionPattern || fallback.fatDistributionPattern,
      estimatedWaistCm:
        typeof parsedAi.estimatedWaistCm === "number"
          ? Number(parsedAi.estimatedWaistCm.toFixed(1))
          : fallback.estimatedWaistCm,
      estimatedHipCm:
        typeof parsedAi.estimatedHipCm === "number"
          ? Number(parsedAi.estimatedHipCm.toFixed(1))
          : fallback.estimatedHipCm,
      postureAndSymmetryNotes:
        parsedAi.postureAndSymmetryNotes || fallback.postureAndSymmetryNotes,
      clinicalObservations:
        Array.isArray(parsedAi.clinicalObservations) &&
        parsedAi.clinicalObservations.length > 0
          ? parsedAi.clinicalObservations.slice(0, 5)
          : fallback.clinicalObservations,
      confidenceLevel:
        parsedAi.confidenceLevel === "alta" ||
        parsedAi.confidenceLevel === "moderada" ||
        parsedAi.confidenceLevel === "preliminar"
          ? parsedAi.confidenceLevel
          : "moderada",
      disclaimer: fallback.disclaimer,
    };

    return NextResponse.json({ ok: true, analysis: result });
  } catch {
    return NextResponse.json({
      ok: true,
      analysis: buildDeterministicFallback(input),
    });
  }
}
