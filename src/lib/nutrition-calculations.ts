import {
  parseNumericField,
  type ActivityFactorKey,
  type AiBodyAnalysisResult,
  type AnamnesisAnswers,
} from "@/lib/anamnesis-schema";

export interface ClinicalNutritionReport {
  generatedAt: string;
  hasCoreMetrics: boolean;
  // Dados base
  biologicalSex: "female" | "male";
  ageYears: number | null;
  weightKg: number | null;
  heightCm: number | null;

  // IMC & Peso
  bmi: number | null;
  bmiClassification: string;
  healthyWeightMinKg: number | null;
  healthyWeightMaxKg: number | null;
  idealWeightDevineKg: number | null;
  weightDeltaToTargetKg: number | null;

  // Metabolismo & Energia (padrão DietSystem)
  bmrMifflinKcal: number | null;
  bmrHarrisBenedictKcal: number | null;
  bmrKatchMcArdleKcal: number | null;
  activityMultiplier: number;
  tdeeKcal: number | null;
  suggestedTargetKcal: number | null;
  targetCalorieRationale: string;

  // Macronutrientes e Hidratação
  proteinGrams: number | null;
  proteinGramsPerKg: number | null;
  fatGrams: number | null;
  fatGramsPerKg: number | null;
  carbsGrams: number | null;
  fiberGrams: number | null;
  idealWaterLiters: number | null;
  currentWaterLiters: number | null;
  waterGapLiters: number | null;

  // Composição Corporal
  bodyFatPercent: number | null;
  bodyFatUsNavyPercent: number | null;
  bodyFatDeurenbergPercent: number | null;
  bodyFatMethod: string;
  bodyFatClassification: string;
  leanMassKg: number | null;
  fatMassKg: number | null;

  // Risco Cardiometabólico (OMS)
  waistCm: number | null;
  hipCm: number | null;
  neckCm: number | null;
  waistHipRatio: number | null;
  waistHipRisk: string;
  waistHeightRatio: number | null;
  waistHeightRisk: string;
  waistCircumferenceRisk: string;

  // Idade Metabólica & Hábitos
  metabolicAgeYears: number | null;
  metabolicAgeDeltaYears: number | null;
  metabolicAgeNote: string;
  estimatedSleepHours: number | null;
  lifestyleScore: number;

  // Alertas clínicos para a Dra. Letícia
  clinicalFlags: string[];
}

const ACTIVITY_MULTIPLIERS: Record<ActivityFactorKey, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

function classifyBmi(bmi: number): string {
  if (bmi < 18.5) return "Baixo peso (OMS < 18,5)";
  if (bmi < 25) return "Eutrofia / Peso adequado (18,5 – 24,9)";
  if (bmi < 30) return "Sobrepeso (25,0 – 29,9)";
  if (bmi < 35) return "Obesidade Grau I (30,0 – 34,9)";
  if (bmi < 40) return "Obesidade Grau II (35,0 – 39,9)";
  return "Obesidade Grau III (≥ 40,0)";
}

function classifyBodyFat(bf: number, sex: "female" | "male"): string {
  if (sex === "female") {
    if (bf < 14) return "Gordura essencial / Muito baixa (< 14%)";
    if (bf < 21) return "Atleta (14% – 20,9%)";
    if (bf < 25) return "Fitness / Ótima (21% – 24,9%)";
    if (bf < 32) return "Saudável / Aceitável (25% – 31,9%)";
    return "Elevada (≥ 32%)";
  }
  if (bf < 6) return "Gordura essencial / Muito baixa (< 6%)";
  if (bf < 14) return "Atleta (6% – 13,9%)";
  if (bf < 18) return "Fitness / Ótima (14% – 17,9%)";
  if (bf < 25) return "Saudável / Aceitável (18% – 24,9%)";
  return "Elevada (≥ 25%)";
}

function estimateSleepHours(wake: string, sleep: string): number | null {
  const [wh, wm] = wake.split(":").map(Number);
  const [sh, sm] = sleep.split(":").map(Number);
  if (
    !Number.isFinite(wh) ||
    !Number.isFinite(wm) ||
    !Number.isFinite(sh) ||
    !Number.isFinite(sm)
  ) {
    return null;
  }
  const wakeMin = wh * 60 + wm;
  const sleepMin = sh * 60 + sm;
  let diff = wakeMin - sleepMin;
  if (diff <= 0) diff += 24 * 60;
  return Number((diff / 60).toFixed(1));
}

/**
 * Fórmula US Navy (Hodgdon & Beckett) oficial enviada pela Dra. Letícia,
 * recebendo medidas em centímetros e convertendo internamente para polegadas (÷ 2,54):
 * - Homens:   86,010 × log10(cintura - pescoço) - 70,041 × log10(altura) + 36,76
 * - Mulheres: 163,205 × log10(cintura + quadril - pescoço) - 97,684 × log10(altura) - 78,387
 */
function calculateUsNavyBodyFat(params: {
  sex: "female" | "male";
  heightCm: number;
  waistCm: number | null;
  hipCm: number | null;
  neckCm: number | null;
}): number | null {
  const { sex, heightCm, waistCm, hipCm, neckCm } = params;
  if (!waistCm || !neckCm) return null;

  const heightIn = heightCm / 2.54;
  const waistIn = waistCm / 2.54;
  const neckIn = neckCm / 2.54;

  if (sex === "male") {
    const diffIn = waistIn - neckIn;
    if (diffIn <= 2) return null;
    const bf =
      86.01 * Math.log10(diffIn) - 70.041 * Math.log10(heightIn) + 36.76;
    if (!Number.isFinite(bf) || bf < 4 || bf > 60) return null;
    return Number(bf.toFixed(1));
  }

  if (!hipCm) return null;
  const hipIn = hipCm / 2.54;
  const sumDiffIn = waistIn + hipIn - neckIn;
  if (sumDiffIn <= 4) return null;
  const bf =
    163.205 * Math.log10(sumDiffIn) - 97.684 * Math.log10(heightIn) - 78.387;
  if (!Number.isFinite(bf) || bf < 8 || bf > 65) return null;
  return Number(bf.toFixed(1));
}

/**
 * Fórmula de Deurenberg (1991):
 * % Gordura ≈ (1,20 × IMC) + (0,23 × idade) − (10,8 × sexo) − 5,4
 * (sexo = 1 para homens, 0 para mulheres)
 */
function calculateDeurenbergBodyFat(
  bmi: number | null,
  age: number | null,
  sex: "female" | "male"
): number | null {
  if (bmi === null || age === null) return null;
  const sexFlag = sex === "male" ? 1 : 0;
  const bf = 1.2 * bmi + 0.23 * age - 10.8 * sexFlag - 5.4;
  if (!Number.isFinite(bf)) return null;
  return Number(Math.max(5, Math.min(60, bf)).toFixed(1));
}

/**
 * Gera o conjunto completo de índices clínicos nutricionais (padrão DietSystem)
 * a partir da anamnese e da análise opcional de fotos por IA.
 */
export function buildClinicalNutritionReport(
  answers: AnamnesisAnswers,
  aiAnalysis?: AiBodyAnalysisResult | null
): ClinicalNutritionReport {
  const sex = answers.biologicalSex;
  const age = parseNumericField(answers.ageYears);
  const weight = parseNumericField(answers.weightKg);
  const heightCm = parseNumericField(answers.heightCm);
  const targetWeight = parseNumericField(answers.targetWeightKg);

  // Usa medidas da fita métrica ou, se ausentes, estimativas da IA por foto
  const waistCm =
    parseNumericField(answers.waistCm) ?? aiAnalysis?.estimatedWaistCm ?? null;
  const hipCm =
    parseNumericField(answers.hipCm) ?? aiAnalysis?.estimatedHipCm ?? null;
  const neckCm = parseNumericField(answers.neckCm);
  const currentWater = parseNumericField(answers.waterLiters);

  const hasCoreMetrics = Boolean(
    age && weight && heightCm && weight >= 25 && heightCm >= 110
  );

  const heightM = heightCm ? heightCm / 100 : null;
  const bmi =
    weight && heightM ? Number((weight / (heightM * heightM)).toFixed(1)) : null;

  const healthyWeightMinKg = heightM
    ? Number((18.5 * heightM * heightM).toFixed(1))
    : null;
  const healthyWeightMaxKg = heightM
    ? Number((24.9 * heightM * heightM).toFixed(1))
    : null;

  // Fórmula de Devine (peso ideal clínico de referência)
  let idealWeightDevineKg: number | null = null;
  if (heightCm && heightCm >= 140) {
    const inchesOver5Ft = Math.max(0, (heightCm - 152.4) / 2.54);
    const base = sex === "male" ? 50 : 45.5;
    idealWeightDevineKg = Number((base + 2.3 * inchesOver5Ft).toFixed(1));
  }

  const weightDeltaToTargetKg =
    weight && targetWeight ? Number((targetWeight - weight).toFixed(1)) : null;

  // Composição corporal: calcula AMBOS os métodos oficiais (US Navy e Deurenberg)
  // Prioridade principal: US Navy (fita métrica) -> Deurenberg (IMC + idade + sexo) -> estimativa visual IA
  const bodyFatUsNavyPercent = heightCm
    ? calculateUsNavyBodyFat({
        sex,
        heightCm,
        waistCm: parseNumericField(answers.waistCm),
        hipCm: parseNumericField(answers.hipCm),
        neckCm,
      })
    : null;

  const bodyFatDeurenbergPercent = calculateDeurenbergBodyFat(bmi, age, sex);

  let bodyFatPercent: number | null = null;
  let bodyFatMethod = "Não calculado";

  if (bodyFatUsNavyPercent !== null) {
    bodyFatPercent = bodyFatUsNavyPercent;
    bodyFatMethod = "US Navy — Circunferências (Hodgdon & Beckett)";
  } else if (aiAnalysis && aiAnalysis.mode === "gemini-vision" && aiAnalysis.estimatedBodyFatMid > 0) {
    bodyFatPercent = Number(aiAnalysis.estimatedBodyFatMid.toFixed(1));
    bodyFatMethod = "Estimativa Visual por Fotos (Gemini Vision)";
  } else if (bodyFatDeurenbergPercent !== null) {
    bodyFatPercent = bodyFatDeurenbergPercent;
    bodyFatMethod = "Deurenberg (1,20×IMC + 0,23×idade − 10,8×sexo − 5,4)";
  }

  const fatMassKg =
    weight && bodyFatPercent !== null
      ? Number(((weight * bodyFatPercent) / 100).toFixed(1))
      : null;
  const leanMassKg =
    weight && fatMassKg !== null
      ? Number((weight - fatMassKg).toFixed(1))
      : null;

  // Taxa Metabólica Basal (TMB)
  let bmrMifflinKcal: number | null = null;
  let bmrHarrisBenedictKcal: number | null = null;
  if (weight && heightCm && age) {
    bmrMifflinKcal = Math.round(
      10 * weight + 6.25 * heightCm - 5 * age + (sex === "male" ? 5 : -161)
    );
    bmrHarrisBenedictKcal = Math.round(
      sex === "male"
        ? 88.362 + 13.397 * weight + 4.799 * heightCm - 5.677 * age
        : 447.593 + 9.247 * weight + 3.098 * heightCm - 4.33 * age
    );
  }

  const bmrKatchMcArdleKcal =
    leanMassKg !== null ? Math.round(370 + 21.6 * leanMassKg) : null;

  const activityMultiplier =
    ACTIVITY_MULTIPLIERS[answers.activityFactor] ?? 1.55;
  const baseBmr = bmrMifflinKcal ?? bmrKatchMcArdleKcal;
  const tdeeKcal = baseBmr ? Math.round(baseBmr * activityMultiplier) : null;

  // Meta Calórica + Macros conforme objetivo
  let suggestedTargetKcal: number | null = null;
  let targetCalorieRationale = "Aguardando peso, altura e idade";
  let proteinPerKg = 1.8;
  let fatPerKg = 0.85;

  if (tdeeKcal) {
    switch (answers.primaryGoal) {
      case "emagrecimento":
        suggestedTargetKcal = Math.max(
          baseBmr ?? 1200,
          Math.round(tdeeKcal * 0.82)
        );
        targetCalorieRationale =
          "Déficit calórico moderado (-18% do GET) preservando massa magra e saciedade.";
        proteinPerKg = 2.0;
        fatPerKg = 0.8;
        break;
      case "hipertrofia":
        suggestedTargetKcal = Math.round(tdeeKcal * 1.12);
        targetCalorieRationale =
          "Superávit calórico controlado (+12% do GET) focado em ganho limpo de massa magra.";
        proteinPerKg = 2.0;
        fatPerKg = 0.9;
        break;
      case "recomposicao":
        suggestedTargetKcal = Math.round(tdeeKcal * 0.93);
        targetCalorieRationale =
          "Leve déficit (-7% do GET) com aporte proteico elevado para recomposição corporal.";
        proteinPerKg = 2.1;
        fatPerKg = 0.85;
        break;
      case "performance":
        suggestedTargetKcal = Math.round(tdeeKcal * 1.06);
        targetCalorieRationale =
          "Normocalórico a leve superávit (+6% do GET) priorizando glicogênio e recuperação.";
        proteinPerKg = 1.9;
        fatPerKg = 0.9;
        break;
      case "saude_mulher":
        suggestedTargetKcal = Math.round(tdeeKcal * 0.95);
        targetCalorieRationale =
          "Estratégia equilibrada (sem restrição severa) protegendo eixo hormonal e energia.";
        proteinPerKg = 1.7;
        fatPerKg = 0.95;
        break;
      case "gestacao_pos_parto":
        suggestedTargetKcal = Math.round(tdeeKcal * 1.08);
        targetCalorieRationale =
          "Aporte adequado para gestação/lactação com foco em densidade nutricional e micronutrientes.";
        proteinPerKg = 1.6;
        fatPerKg = 0.95;
        break;
      case "saude_metabolica":
      case "saude_intestinal":
        suggestedTargetKcal = Math.round(tdeeKcal * 0.92);
        targetCalorieRationale =
          "Modulação metabólica e intestinal priorizando fibras, polifenóis e controle glicêmico.";
        proteinPerKg = 1.8;
        fatPerKg = 0.85;
        break;
      default:
        suggestedTargetKcal = tdeeKcal;
        targetCalorieRationale =
          "Normocalórico (100% do GET) voltado para reeducação alimentar e constância.";
        proteinPerKg = 1.6;
        fatPerKg = 0.9;
        break;
    }
  }

  // Referência de peso para proteína (evita superestimar em IMC >= 30 usando peso ajustado)
  const proteinRefWeight =
    weight && bmi && bmi >= 30 && idealWeightDevineKg
      ? idealWeightDevineKg + 0.25 * (weight - idealWeightDevineKg)
      : weight;

  const proteinGrams = proteinRefWeight
    ? Math.round(proteinRefWeight * proteinPerKg)
    : null;
  const fatGrams = proteinRefWeight
    ? Math.round(proteinRefWeight * fatPerKg)
    : null;
  const carbsGrams =
    suggestedTargetKcal && proteinGrams !== null && fatGrams !== null
      ? Math.max(
          50,
          Math.round((suggestedTargetKcal - proteinGrams * 4 - fatGrams * 9) / 4)
        )
      : null;

  const fiberGrams = suggestedTargetKcal
    ? Math.max(25, Math.round((suggestedTargetKcal / 1000) * 14))
    : null;

  // Hidratação (35 mL/kg base + ajuste treino)
  const mlPerKg =
    answers.activityFactor === "active" ||
    answers.activityFactor === "very_active"
      ? 40
      : answers.activityFactor === "moderate"
        ? 37
        : 35;
  const idealWaterLiters = weight
    ? Number(((weight * mlPerKg) / 1000).toFixed(2))
    : null;
  const waterGapLiters =
    idealWaterLiters !== null && currentWater !== null
      ? Number((currentWater - idealWaterLiters).toFixed(2))
      : null;

  // Índices Cardiometabólicos (OMS)
  const waistHipRatio =
    waistCm && hipCm ? Number((waistCm / hipCm).toFixed(2)) : null;

  let waistHipRisk = "Informe cintura e quadril";
  if (waistHipRatio !== null) {
    if (sex === "female") {
      waistHipRisk =
        waistHipRatio < 0.8
          ? "Baixo risco (< 0,80)"
          : waistHipRatio <= 0.85
            ? "Risco moderado (0,80 – 0,85)"
            : "Risco elevado (> 0,85 — OMS)";
    } else {
      waistHipRisk =
        waistHipRatio < 0.9
          ? "Baixo risco (< 0,90)"
          : waistHipRatio <= 0.99
            ? "Risco moderado (0,90 – 0,99)"
            : "Risco elevado (≥ 1,00 — OMS)";
    }
  }

  const waistHeightRatio =
    waistCm && heightCm ? Number((waistCm / heightCm).toFixed(2)) : null;
  let waistHeightRisk = "Informe cintura e altura";
  if (waistHeightRatio !== null) {
    if (waistHeightRatio < 0.43) {
      waistHeightRisk = "Muito baixo (< 0,43)";
    } else if (waistHeightRatio < 0.5) {
      waistHeightRisk = "Saudável (< 0,50 — ideal)";
    } else if (waistHeightRatio < 0.6) {
      waistHeightRisk = "Atenção / Risco aumentado (0,50 – 0,59)";
    } else {
      waistHeightRisk = "Risco cardiometabólico elevado (≥ 0,60)";
    }
  }

  let waistCircumferenceRisk = "Informe a circunferência da cintura";
  if (waistCm !== null) {
    if (sex === "female") {
      waistCircumferenceRisk =
        waistCm < 80
          ? "Adequada (< 80 cm)"
          : waistCm < 88
            ? "Risco aumentado (80 – 87,9 cm)"
            : "Risco substancialmente elevado (≥ 88 cm — OMS)";
    } else {
      waistCircumferenceRisk =
        waistCm < 94
          ? "Adequada (< 94 cm)"
          : waistCm < 102
            ? "Risco aumentado (94 – 101,9 cm)"
            : "Risco substancialmente elevado (≥ 102 cm — OMS)";
    }
  }

  // Sono e Score de Hábitos (0-100)
  const sleepHours = estimateSleepHours(answers.wakeUpTime, answers.sleepTime);
  let score = 60;

  if (answers.sleepQuality === "otima") score += 12;
  else if (answers.sleepQuality === "regular") score += 4;
  else score -= 8;

  if (sleepHours !== null) {
    if (sleepHours >= 7 && sleepHours <= 9) score += 8;
    else if (sleepHours < 6) score -= 8;
  }

  if (answers.stressLevel === "baixo") score += 8;
  else if (answers.stressLevel === "alto" || answers.stressLevel === "muito_alto")
    score -= 8;

  if (answers.bowelHabit === "diario_normal") score += 7;
  else score -= 5;

  if (
    answers.trainsRegularly === "sim" ||
    answers.trainsRegularly === "treino_casa" ||
    answers.trainsRegularly === "esporte_recreativo"
  ) {
    score += 10;
  } else if (answers.trainsRegularly === "retomando") {
    score += 4;
  } else {
    score -= 6;
  }

  if (answers.alcoholIntake === "frequente") score -= 7;
  if (answers.smokingStatus === "sim") score -= 8;

  if (waterGapLiters !== null) {
    if (waterGapLiters >= -0.2) score += 7;
    else if (waterGapLiters < -0.7) score -= 7;
  }

  const lifestyleScore = Math.max(15, Math.min(100, Math.round(score)));

  // Idade Metabólica Estimada (indicador educativo composto por %G, atividade, sono, IMC e RCE)
  let metabolicAgeYears: number | null = null;
  let metabolicAgeDeltaYears: number | null = null;
  let metabolicAgeNote = "Aguardando idade, peso e altura.";

  if (age !== null && bmi !== null) {
    let delta = 0;

    // Componente composição corporal / % gordura
    if (bodyFatPercent !== null) {
      const refMid = sex === "female" ? 25 : 17;
      delta += (bodyFatPercent - refMid) * 0.45;
    } else if (bmi > 25) {
      delta += (bmi - 24) * 0.9;
    }

    // Componente atividade física e massa muscular
    if (answers.activityFactor === "very_active") delta -= 4;
    else if (answers.activityFactor === "active") delta -= 3;
    else if (answers.activityFactor === "moderate") delta -= 1.5;
    else if (answers.activityFactor === "sedentary") delta += 3;

    // Componente sono + estresse + risco central (RCE)
    if (answers.sleepQuality === "ruim" || answers.sleepQuality === "fragmentado") {
      delta += 1.5;
    }
    if (answers.stressLevel === "alto") delta += 1;
    if (waistHeightRatio !== null && waistHeightRatio >= 0.55) delta += 2;

    const clampedDelta = Math.max(-10, Math.min(18, Math.round(delta)));
    metabolicAgeYears = Math.max(18, Math.round(age + clampedDelta));
    metabolicAgeDeltaYears = metabolicAgeYears - Math.round(age);
    metabolicAgeNote =
      metabolicAgeDeltaYears <= 0
        ? "Perfil metabólico favorável frente à idade cronológica (estimativa educativa)."
        : "Indica oportunidade de melhora em composição corporal, sono e gasto ativo (estimativa educativa).";
  }

  // Alertas Clínicos Automáticos para o Dossiê da Dra. Letícia
  const clinicalFlags: string[] = [];

  if (waterGapLiters !== null && waterGapLiters <= -0.5) {
    clinicalFlags.push(
      `Hidratação abaixo da meta: ingere ~${currentWater} L/dia vs. meta estimada de ${idealWaterLiters} L/dia.`
    );
  }
  if (sleepHours !== null && sleepHours < 6.5) {
    clinicalFlags.push(
      `Privação de sono potencial (~${sleepHours}h/noite) — pode elevar grelina, cortisol e compulsão noturna.`
    );
  }
  if (answers.sleepQuality === "ruim" || answers.sleepQuality === "fragmentado") {
    clinicalFlags.push("Relato de sono fragmentado ou insônia frequente.");
  }
  if (answers.bowelHabit !== "diario_normal") {
    clinicalFlags.push(
      `Alteração de trânsito intestinal (${answers.bowelHabit}) — avaliar fibras, água e microbiota.`
    );
  }
  if (answers.recentExams === "nao_tenho") {
    clinicalFlags.push(
      "Sem exames laboratoriais recentes — avaliar solicitação de painel bioquímico básico."
    );
  }
  if (answers.stressLevel === "alto" || answers.stressLevel === "muito_alto") {
    clinicalFlags.push(
      "Estresse elevado — priorizar aderência prática e manejo de gatilhos."
    );
  }
  if (answers.alcoholIntake === "frequente") {
    clinicalFlags.push(
      "Consumo frequente de álcool — ajustar calorias vazias, hidratação e recuperação."
    );
  }
  if (answers.caffeineIntake === "5_ou_mais") {
    clinicalFlags.push(
      "Alta ingestão de cafeína (5+ xícaras/dia) — avaliar impacto no sono e absorção de ferro."
    );
  }
  const symptomsJoined = [
    ...(answers.frequentSymptoms ?? []).filter((s) => s !== "Outros"),
    answers.otherSymptoms?.trim() || "",
  ].filter(Boolean);

  if (symptomsJoined.length > 0) {
    clinicalFlags.push(
      `Sintomas recorrentes relatados: ${symptomsJoined.join(", ")}.`
    );
  }
  if (answers.diagnosedConditions.length > 0) {
    clinicalFlags.push(
      `Condições informadas: ${answers.diagnosedConditions.join(", ")}.`
    );
  }
  if (
    answers.allergiesIntolerances.trim() &&
    !/^(nenhum|nenhuma|nao|não|none|ninguna)$/i.test(
      answers.allergiesIntolerances.trim()
    )
  ) {
    clinicalFlags.push(
      `Atenção a alergias/intolerâncias: ${answers.allergiesIntolerances.trim()}.`
    );
  }
  if (waistHeightRatio !== null && waistHeightRatio >= 0.5) {
    clinicalFlags.push(
      `RCE de ${waistHeightRatio} (≥ 0,50) — monitorar adiposidade central na evolução.`
    );
  }

  return {
    generatedAt: new Date().toISOString(),
    hasCoreMetrics,
    biologicalSex: sex,
    ageYears: age,
    weightKg: weight,
    heightCm,
    bmi,
    bmiClassification: bmi !== null ? classifyBmi(bmi) : "Aguardando medidas",
    healthyWeightMinKg,
    healthyWeightMaxKg,
    idealWeightDevineKg,
    weightDeltaToTargetKg,
    bmrMifflinKcal,
    bmrHarrisBenedictKcal,
    bmrKatchMcArdleKcal,
    activityMultiplier,
    tdeeKcal,
    suggestedTargetKcal,
    targetCalorieRationale,
    proteinGrams,
    proteinGramsPerKg: proteinPerKg,
    fatGrams,
    fatGramsPerKg: fatPerKg,
    carbsGrams,
    fiberGrams,
    idealWaterLiters,
    currentWaterLiters: currentWater,
    waterGapLiters,
    bodyFatPercent,
    bodyFatUsNavyPercent,
    bodyFatDeurenbergPercent,
    bodyFatMethod,
    bodyFatClassification:
      bodyFatPercent !== null
        ? classifyBodyFat(bodyFatPercent, sex)
        : "Não calculado",
    leanMassKg,
    fatMassKg,
    waistCm,
    hipCm,
    neckCm,
    waistHipRatio,
    waistHipRisk,
    waistHeightRatio,
    waistHeightRisk,
    waistCircumferenceRisk,
    metabolicAgeYears,
    metabolicAgeDeltaYears,
    metabolicAgeNote,
    estimatedSleepHours: sleepHours,
    lifestyleScore,
    clinicalFlags,
  };
}
