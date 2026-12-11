import type { AiBodyAnalysisResult } from "@/lib/anamnesis-schema";

/**
 * Estimativas corporais determinísticas usadas pela "avaliação por fotos".
 *
 * Princípio (baseado na literatura de avaliação remota):
 * - Números (% de gordura, cintura, quadril) só saem de equações antropométricas
 *   validadas, alimentadas por medidas de fita informadas pelo paciente.
 * - Um modelo de visão genérico (Gemini, GPT etc.) NÃO mede centímetros numa foto
 *   sem escala calibrada; apps validados usam modelos próprios + altura como escala
 *   e protocolo padronizado. Por isso a IA aqui só faz leitura qualitativa e
 *   checagem de qualidade das fotos (ver rota analyze-photos).
 *
 * Equações e erro típico (EPE/SEE aproximado vs. DXA/densitometria):
 * - US Navy (Hodgdon & Beckett, 1984): cintura + pescoço (+ quadril em mulheres). ~3–4 pontos.
 * - RFM, Relative Fat Mass (Woolcott & Bergman, 2018): altura/cintura + sexo. ~3,5–4 pontos.
 * - Deurenberg (1991): IMC + idade + sexo. ~4–5 pontos; sem medida de fita.
 */

export type BodyEstimateMethod = "us-navy" | "rfm" | "deurenberg-bmi";

export interface BodyEstimateInput {
  biologicalSex: "female" | "male";
  ageYears: number;
  weightKg: number;
  heightCm: number;
  waistCm?: number | null;
  hipCm?: number | null;
  neckCm?: number | null;
  /** Circunferências estimadas pela silhueta das fotos (usadas só sem fita). */
  photoWaistCm?: number | null;
  photoHipCm?: number | null;
}

export interface BodyEstimate {
  method: BodyEstimateMethod;
  methodLabel: string;
  bodyFatMid: number;
  bodyFatMin: number;
  bodyFatMax: number;
  waistCm: number | null;
  hipCm: number | null;
  waistHeightRatio: number | null;
  waistHipRatio: number | null;
  /** De onde veio a cintura/quadril: fita, foto ou nenhum. */
  measurementSource: "fita" | "foto" | "fita+foto" | "nenhuma";
}

const METHOD_LABEL: Record<BodyEstimateMethod, string> = {
  "us-navy": "US Navy (cintura, pescoço e quadril por fita)",
  rfm: "RFM — Relative Fat Mass (altura e cintura por fita)",
  "deurenberg-bmi": "Deurenberg (IMC, idade e sexo — sem fita)",
};

// Meia-largura da faixa ≈ erro típico de cada equação, para não passar falsa precisão.
const HALF_RANGE: Record<BodyEstimateMethod, number> = {
  "us-navy": 3.5,
  rfm: 4,
  "deurenberg-bmi": 5,
};

function plausibleCm(v: number | null | undefined, min: number, max: number) {
  return typeof v === "number" && Number.isFinite(v) && v >= min && v <= max
    ? v
    : null;
}

const round1 = (n: number) => Number(n.toFixed(1));

export function estimateBodyComposition(input: BodyEstimateInput): BodyEstimate {
  const female = input.biologicalSex === "female";
  const tapeWaist = plausibleCm(input.waistCm, 40, 220);
  const tapeHip = plausibleCm(input.hipCm, 50, 230);
  const photoWaist = plausibleCm(input.photoWaistCm, 45, 200);
  const photoHip = plausibleCm(input.photoHipCm, 60, 210);
  const waist = tapeWaist ?? photoWaist;
  const hip = tapeHip ?? photoHip;
  const usedPhoto =
    (!tapeWaist && !!photoWaist) || (!tapeHip && !!photoHip && !!waist);
  const usedTape = !!tapeWaist || !!tapeHip;
  const neck = plausibleCm(input.neckCm, 20, 70);

  let method: BodyEstimateMethod = "deurenberg-bmi";
  let mid: number | null = null;

  if (waist && neck) {
    let navy: number | null = null;
    if (!female && waist - neck > 5) {
      navy =
        495 /
          (1.0324 -
            0.19077 * Math.log10(waist - neck) +
            0.15456 * Math.log10(input.heightCm)) -
        450;
    } else if (female && hip && waist + hip - neck > 10) {
      navy =
        495 /
          (1.29579 -
            0.35004 * Math.log10(waist + hip - neck) +
            0.221 * Math.log10(input.heightCm)) -
        450;
    }
    if (navy !== null && Number.isFinite(navy) && navy >= 3 && navy <= 60) {
      method = "us-navy";
      mid = navy;
    }
  }

  if (mid === null && waist) {
    const rfm = 64 - 20 * (input.heightCm / waist) + (female ? 12 : 0);
    if (Number.isFinite(rfm) && rfm >= 3 && rfm <= 60) {
      method = "rfm";
      mid = rfm;
    }
  }

  if (mid === null) {
    const heightM = input.heightCm / 100;
    const bmi = input.weightKg / (heightM * heightM);
    mid = 1.2 * bmi + 0.23 * input.ageYears - 10.8 * (female ? 0 : 1) - 5.4;
    method = "deurenberg-bmi";
  }

  const bodyFatMid = round1(Math.max(4, Math.min(60, mid)));
  // Medida pela foto soma incerteza à da equação.
  const half = HALF_RANGE[method] + (usedPhoto && method !== "deurenberg-bmi" ? 2.5 : 0);

  return {
    method,
    methodLabel:
      usedPhoto && method !== "deurenberg-bmi"
        ? `${METHOD_LABEL[method]} — com medida estimada pela foto`
        : METHOD_LABEL[method],
    bodyFatMid,
    bodyFatMin: round1(Math.max(3, bodyFatMid - half)),
    bodyFatMax: round1(Math.min(65, bodyFatMid + half)),
    waistCm: waist,
    hipCm: hip,
    waistHeightRatio: waist ? Number((waist / input.heightCm).toFixed(2)) : null,
    waistHipRatio: waist && hip ? Number((waist / hip).toFixed(2)) : null,
    measurementSource: usedPhoto
      ? usedTape
        ? "fita+foto"
        : "foto"
      : usedTape
        ? "fita"
        : "nenhuma",
  };
}

/** Padrão de distribuição só a partir de medidas de fita (OMS: RCQ; RCE ≥ 0,5). */
export function describeFatDistribution(
  estimate: BodyEstimate,
  biologicalSex: "female" | "male"
): string {
  const { waistHeightRatio: rce, waistHipRatio: rcq } = estimate;
  if (rce === null && rcq === null) {
    return "Sem medidas de fita: distribuição de gordura a confirmar na consulta (as fotos ficam na pasta para leitura visual da Dra. Letícia).";
  }
  const rcqLimit = biologicalSex === "female" ? 0.85 : 0.9;
  const central =
    (rce !== null && rce >= 0.5) || (rcq !== null && rcq >= rcqLimit);
  const parts: string[] = [];
  if (rce !== null) parts.push(`RCE ${rce}`);
  if (rcq !== null) parts.push(`RCQ ${rcq}`);
  return central
    ? `Tendência de acúmulo central/abdominal (${parts.join(" · ")}) — priorizar acompanhamento da cintura.`
    : `Sem indício de acúmulo central pelas medidas (${parts.join(" · ")}).`;
}

export function confidenceFromInputs(
  estimate: BodyEstimate,
  goodPhotos: number
): AiBodyAnalysisResult["confidenceLevel"] {
  if (estimate.measurementSource === "foto") return "preliminar";
  if (estimate.method === "us-navy" && estimate.measurementSource === "fita" && goodPhotos >= 2)
    return "alta";
  if (estimate.method !== "deurenberg-bmi") return "moderada";
  return "preliminar";
}

export const PHOTO_ANALYSIS_DISCLAIMER =
  "Estimativa de apoio ao raciocínio nutricional: os números vêm de equações antropométricas com as medidas informadas, e a IA só faz leitura qualitativa das fotos. Não substitui bioimpedância, adipometria ou a avaliação clínica da Dra. Letícia Cabeça (CRN-7 20308).";

const ANGLE_LABEL = {
  photo_front: "frontal",
  photo_side: "lateral",
  photo_back: "posterior",
} as const;

/** Resultado completo sem IA (sem chave, chave em plano gratuito, ou falha da IA). */
export function buildAnthropometricResult(
  input: BodyEstimateInput,
  photoCategories: Array<keyof typeof ANGLE_LABEL>,
  extraObservation?: string,
  photoMeasurement?: AiBodyAnalysisResult["photoMeasurement"]
): AiBodyAnalysisResult {
  const est = estimateBodyComposition(input);
  const angles = photoCategories.map((c) => ANGLE_LABEL[c]).join(", ");
  const observations = [
    `Faixa estimada de gordura corporal: ${est.bodyFatMin}% a ${est.bodyFatMax}% (método: ${est.methodLabel}).`,
  ];
  if (est.method === "deurenberg-bmi") {
    observations.push(
      "Para uma estimativa mais precisa, meça cintura, quadril e pescoço com fita seguindo as instruções da Etapa 1."
    );
  }
  const photoObs = describePhotoMeasurement(photoMeasurement, input);
  if (photoObs) observations.push(photoObs);
  if (extraObservation) observations.push(extraObservation);

  return {
    mode: "anthropometric-fallback",
    analyzedAt: new Date().toISOString(),
    photosAnalyzedCount: photoCategories.length,
    estimatedBodyFatMin: est.bodyFatMin,
    estimatedBodyFatMax: est.bodyFatMax,
    estimatedBodyFatMid: est.bodyFatMid,
    fatDistributionPattern: describeFatDistribution(est, input.biologicalSex),
    estimatedWaistCm: est.waistCm,
    estimatedHipCm: est.hipCm,
    postureAndSymmetryNotes: photoCategories.length
      ? `Fotos arquivadas na pasta do paciente (${photoCategories.length} ângulo(s): ${angles}) para leitura visual e comparação evolutiva pela Dra. Letícia.`
      : "Sem fotos anexadas.",
    clinicalObservations: observations,
    confidenceLevel: confidenceFromInputs(est, 0),
    disclaimer: PHOTO_ANALYSIS_DISCLAIMER,
    method: est.method,
    methodLabel: est.methodLabel,
    photoQuality: [],
    photoMeasurement: photoMeasurement ?? null,
  };
}

/** Frase sobre as medidas da silhueta, comparando com a fita quando houver. */
export function describePhotoMeasurement(
  pm: AiBodyAnalysisResult["photoMeasurement"] | undefined,
  input: BodyEstimateInput
): string | null {
  if (!pm || (pm.waistCm === null && pm.hipCm === null)) return null;
  const parts: string[] = [];
  if (pm.waistCm !== null) {
    const tape = plausibleCm(input.waistCm, 40, 220);
    parts.push(
      tape
        ? `cintura ${pm.waistCm} cm (fita: ${tape} cm, diferença ${round1(pm.waistCm - tape)} cm)`
        : `cintura ${pm.waistCm} cm`
    );
  }
  if (pm.hipCm !== null) {
    const tape = plausibleCm(input.hipCm, 50, 230);
    parts.push(
      tape
        ? `quadril ${pm.hipCm} cm (fita: ${tape} cm, diferença ${round1(pm.hipCm - tape)} cm)`
        : `quadril ${pm.hipCm} cm`
    );
  }
  return `Estimativa pela silhueta das fotos: ${parts.join(" · ")}. Medida aproximada; a fita é a referência.`;
}
