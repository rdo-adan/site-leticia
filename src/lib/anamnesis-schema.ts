import { z } from "zod";

export type BiologicalSex = "female" | "male";

export type PrimaryGoal =
  | "emagrecimento"
  | "hipertrofia"
  | "recomposicao"
  | "saude_mulher"
  | "reeducacao"
  | "performance"
  | "saude_metabolica"
  | "saude_intestinal"
  | "gestacao_pos_parto"
  | "manutencao";

export type DietHistory =
  | "nunca_fez"
  | "efeito_sanfona"
  | "ja_teve_nutri"
  | "conta_propria";

export type ActivityFactorKey =
  | "sedentary"
  | "light"
  | "moderate"
  | "active"
  | "very_active";

export type SleepQuality =
  | "otima"
  | "regular"
  | "poucas_horas"
  | "acorda_cansado"
  | "fragmentado"
  | "ruim";

export type WorkRoutine =
  | "escritorio"
  | "home_office"
  | "em_pe"
  | "turnos"
  | "noturno"
  | "viagens"
  | "casa_filhos"
  | "estudante";

export type StressLevel = "baixo" | "moderado" | "alto" | "muito_alto";

export type AlcoholIntake = "nao_consome" | "social_raro" | "finais_semana" | "frequente";

export type CaffeineIntake = "nao_toma" | "1_2_xicaras" | "3_4_xicaras" | "5_ou_mais";

export type SmokingStatus = "nao" | "ex_fumante" | "sim";

export type TrainStatus = "sim" | "treino_casa" | "esporte_recreativo" | "retomando" | "nao";

export type WorkoutFrequency = "0" | "1-2" | "3-4" | "5-6" | "7";

export type WorkoutIntensity = "nao_treina" | "leve" | "moderado" | "intenso" | "muito_intenso";

export type WorkoutTimeOfDay =
  | "manha_jejum"
  | "manha_pos_cafe"
  | "almoco"
  | "tarde"
  | "noite"
  | "variavel"
  | "nao_treina";

export type BowelHabit =
  | "diario_normal"
  | "cada_2_3_dias"
  | "ressecado"
  | "solto"
  | "gases_estufamento"
  | "irregular";

export type RecentExams = "sim_6_meses" | "sim_1_ano" | "mais_1_ano" | "nao_tenho";

export type MealsPerDay = "2" | "3" | "4" | "5" | "6" | "variavel";

export type CookingAvailability =
  | "cozinha_diario"
  | "preparo_semanal_base"
  | "marmitas_semana"
  | "outra_pessoa_cozinha"
  | "compra_marmitas"
  | "restaurante_trabalho"
  | "come_fora"
  | "misto";

export type DietaryPattern =
  | "como_de_tudo"
  | "onivoro"
  | "sem_carne_vermelha"
  | "pescetariano"
  | "vegetariano"
  | "vegano"
  | "sem_lactose"
  | "sem_gluten";

export interface MealRecallEntry {
  label: string;
  time: string;
  description: string;
}

export type BudgetStyle =
  | "economico_basico"
  | "equilibrado"
  | "ultra_pratico"
  | "flexivel_gourmet";

export type PeakHungerTime = "manha" | "tarde" | "noite" | "madrugada" | "nao_sente";

export type PatientFileCategory =
  | "photo_front"
  | "photo_side"
  | "photo_back"
  | "lab_exam";

export interface PatientUploadedFile {
  id: string;
  category: PatientFileCategory;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl?: string;
  storagePath?: string;
  uploadedAt: string;
}

export interface AiBodyAnalysisResult {
  mode: "gemini-vision" | "anthropometric-fallback";
  analyzedAt: string;
  photosAnalyzedCount: number;
  estimatedBodyFatMin: number;
  estimatedBodyFatMax: number;
  estimatedBodyFatMid: number;
  fatDistributionPattern: string;
  estimatedWaistCm: number | null;
  estimatedHipCm: number | null;
  postureAndSymmetryNotes: string;
  clinicalObservations: string[];
  confidenceLevel: "alta" | "moderada" | "preliminar";
  disclaimer: string;
  /** Equação usada nos números (us-navy | rfm | deurenberg-bmi). Opcional para análises antigas. */
  method?: string;
  methodLabel?: string;
  /** Checagem de qualidade de cada foto feita pela IA (enquadramento, roupa, luz, pose). */
  photoQuality?: Array<{
    angle: "photo_front" | "photo_side" | "photo_back";
    usable: boolean;
    issues: string[];
  }>;
  /** Circunferências estimadas pela silhueta das fotos (MediaPipe, no navegador). */
  photoMeasurement?: {
    waistCm: number | null;
    hipCm: number | null;
    warnings: string[];
  } | null;
}

export interface AnamnesisAnswers {
  // Etapa 1 — Perfil Biológico, Objetivo e Antropometria
  biologicalSex: BiologicalSex;
  ageYears: string;
  primaryGoal: PrimaryGoal;
  dietHistory: DietHistory;
  goalDetails: string;
  weightKg: string;
  heightCm: string;
  targetWeightKg: string;
  waistCm: string;
  hipCm: string;
  neckCm: string;
  armCm: string;
  thighCm: string;

  // Etapa 2 — Rotina, Sono, Hidratação e Estilo de Vida
  profession: string;
  maritalStatus: string;
  wakeUpTime: string;
  sleepTime: string;
  sleepQuality: SleepQuality;
  sleepHours: string;
  workRoutine: WorkRoutine;
  workRoutineDetails: string;
  waterLiters: string;
  stressLevel: StressLevel;
  alcoholIntake: AlcoholIntake;
  caffeineIntake: CaffeineIntake;
  smokingStatus: SmokingStatus;

  // Etapa 3 — Treinos e Nível de Atividade Física
  activityFactor: ActivityFactorKey;
  trainsRegularly: TrainStatus;
  workoutTypes: string;
  workoutFrequency: WorkoutFrequency;
  workoutIntensity: WorkoutIntensity;
  workoutTimeOfDay: WorkoutTimeOfDay;
  workoutDurationMin: string;

  // Etapa 4 — Saúde Clínica, Intestino, Sintomas e Exames
  diagnosedConditions: string[];
  frequentSymptoms: string[];
  otherSymptoms: string;
  otherConditions: string;
  medicationsAndSupplements: string;
  allergiesIntolerances: string;
  bowelHabit: BowelHabit;
  recentExams: RecentExams;
  womensHealthNotes: string;

  // Etapa 5 — Rotina Alimentar, Preparo e Preferências
  mealsPerDay: MealsPerDay;
  dietaryPattern: DietaryPattern;
  cookingAvailability: CookingAvailability;
  budgetStyle: BudgetStyle;
  peakHungerTime: PeakHungerTime;
  mealRecallEntries: MealRecallEntry[];
  currentEatingRecall: string;
  favoriteFoods: string;
  dislikedFoods: string;
  weekendChallenges: string;
  additionalNotes: string;

  // Etapa 6 — Fotos Corporais e Privacidade Clínica
  photoPrivacyConsent: boolean;
  skipPhotosForNow: boolean;
}

export const EMPTY_ANAMNESIS_ANSWERS: AnamnesisAnswers = {
  biologicalSex: "female",
  ageYears: "",
  primaryGoal: "emagrecimento",
  dietHistory: "ja_teve_nutri",
  goalDetails: "",
  weightKg: "",
  heightCm: "",
  targetWeightKg: "",
  waistCm: "",
  hipCm: "",
  neckCm: "",
  armCm: "",
  thighCm: "",

  profession: "",
  maritalStatus: "",
  wakeUpTime: "06:30",
  sleepTime: "22:30",
  sleepQuality: "regular",
  sleepHours: "",
  workRoutineDetails: "",
  workRoutine: "escritorio",
  waterLiters: "2.0",
  stressLevel: "moderado",
  alcoholIntake: "social_raro",
  caffeineIntake: "1_2_xicaras",
  smokingStatus: "nao",

  activityFactor: "moderate",
  trainsRegularly: "sim",
  workoutTypes: "",
  workoutFrequency: "3-4",
  workoutIntensity: "moderado",
  workoutTimeOfDay: "manha_pos_cafe",
  workoutDurationMin: "60",

  diagnosedConditions: [],
  frequentSymptoms: [],
  otherSymptoms: "",
  otherConditions: "",
  medicationsAndSupplements: "",
  allergiesIntolerances: "",
  bowelHabit: "diario_normal",
  recentExams: "sim_6_meses",
  womensHealthNotes: "",

  mealsPerDay: "4",
  dietaryPattern: "como_de_tudo",
  cookingAvailability: "preparo_semanal_base",
  budgetStyle: "equilibrado",
  peakHungerTime: "noite",
  mealRecallEntries: [
    { label: "Café da Manhã", time: "07:30", description: "" },
    { label: "Almoço", time: "12:30", description: "" },
    { label: "Lanche da Tarde", time: "16:30", description: "" },
    { label: "Jantar", time: "20:00", description: "" },
  ],
  currentEatingRecall: "",
  favoriteFoods: "",
  dislikedFoods: "",
  weekendChallenges: "",
  additionalNotes: "",

  photoPrivacyConsent: false,
  skipPhotosForNow: false,
};

const anamnesisBaseSchema = z.object({
  biologicalSex: z.enum(["female", "male"]),
  ageYears: z.string().max(6),
  primaryGoal: z.enum([
    "emagrecimento",
    "hipertrofia",
    "recomposicao",
    "saude_mulher",
    "reeducacao",
    "performance",
    "saude_metabolica",
    "saude_intestinal",
    "gestacao_pos_parto",
    "manutencao",
  ]),
  dietHistory: z
    .enum(["nunca_fez", "efeito_sanfona", "ja_teve_nutri", "conta_propria"])
    .default("ja_teve_nutri"),
  goalDetails: z.string().max(1500),
  weightKg: z.string().max(16),
  heightCm: z.string().max(16),
  targetWeightKg: z.string().max(16),
  waistCm: z.string().max(16),
  hipCm: z.string().max(16),
  neckCm: z.string().max(16),
  armCm: z.string().max(16),
  thighCm: z.string().max(16),

  profession: z.string().max(120).default(""),
  maritalStatus: z.string().max(40).default(""),
  sleepHours: z.string().max(10).default(""),
  workRoutineDetails: z.string().max(1200).default(""),
  wakeUpTime: z.string().max(10),
  sleepTime: z.string().max(10),
  sleepQuality: z.enum([
    "otima",
    "regular",
    "poucas_horas",
    "acorda_cansado",
    "fragmentado",
    "ruim",
  ]),
  workRoutine: z.enum([
    "escritorio",
    "home_office",
    "em_pe",
    "turnos",
    "noturno",
    "viagens",
    "casa_filhos",
    "estudante",
  ]),
  waterLiters: z.string().max(16),
  stressLevel: z.enum(["baixo", "moderado", "alto", "muito_alto"]),
  alcoholIntake: z
    .enum(["nao_consome", "social_raro", "finais_semana", "frequente"])
    .default("social_raro"),
  caffeineIntake: z
    .enum(["nao_toma", "1_2_xicaras", "3_4_xicaras", "5_ou_mais"])
    .default("1_2_xicaras"),
  smokingStatus: z.enum(["nao", "ex_fumante", "sim"]).default("nao"),

  activityFactor: z.enum([
    "sedentary",
    "light",
    "moderate",
    "active",
    "very_active",
  ]),
  trainsRegularly: z.enum([
    "sim",
    "treino_casa",
    "esporte_recreativo",
    "retomando",
    "nao",
  ]),
  workoutTypes: z.string().max(400),
  workoutFrequency: z.enum(["0", "1-2", "3-4", "5-6", "7"]),
  workoutIntensity: z
    .enum(["nao_treina", "leve", "moderado", "intenso", "muito_intenso"])
    .default("moderado"),
  workoutTimeOfDay: z.enum([
    "manha_jejum",
    "manha_pos_cafe",
    "almoco",
    "tarde",
    "noite",
    "variavel",
    "nao_treina",
  ]),
  workoutDurationMin: z.string().max(16),

  diagnosedConditions: z.array(z.string().max(80)).max(25),
  frequentSymptoms: z.array(z.string().max(80)).max(20).default([]),
  otherSymptoms: z.string().max(800).default(""),
  otherConditions: z.string().max(800),
  medicationsAndSupplements: z.string().max(1200),
  allergiesIntolerances: z.string().max(800),
  bowelHabit: z.enum([
    "diario_normal",
    "cada_2_3_dias",
    "ressecado",
    "solto",
    "gases_estufamento",
    "irregular",
  ]),
  recentExams: z.enum(["sim_6_meses", "sim_1_ano", "mais_1_ano", "nao_tenho"]),
  womensHealthNotes: z.string().max(1000),

  mealsPerDay: z.enum(["2", "3", "4", "5", "6", "variavel"]),
  dietaryPattern: z
    .enum([
      "como_de_tudo",
      "onivoro",
      "sem_carne_vermelha",
      "pescetariano",
      "vegetariano",
      "vegano",
      "sem_lactose",
      "sem_gluten",
    ])
    .default("como_de_tudo"),
  cookingAvailability: z.enum([
    "cozinha_diario",
    "preparo_semanal_base",
    "marmitas_semana",
    "outra_pessoa_cozinha",
    "compra_marmitas",
    "restaurante_trabalho",
    "come_fora",
    "misto",
  ]),
  budgetStyle: z
    .enum(["economico_basico", "equilibrado", "ultra_pratico", "flexivel_gourmet"])
    .default("equilibrado"),
  peakHungerTime: z
    .enum(["manha", "tarde", "noite", "madrugada", "nao_sente"])
    .default("noite"),
  mealRecallEntries: z
    .array(
      z.object({
        label: z.string().max(80),
        time: z.string().max(16),
        description: z.string().max(600),
      })
    )
    .max(10)
    .default([]),
  currentEatingRecall: z.string().max(2500),
  favoriteFoods: z.string().max(1000),
  dislikedFoods: z.string().max(1000),
  weekendChallenges: z.string().max(1200),
  additionalNotes: z.string().max(1500),

  photoPrivacyConsent: z.boolean(),
  skipPhotosForNow: z.boolean(),
});

export const anamnesisDraftSchema = anamnesisBaseSchema.partial();

export function parseNumericField(raw: string): number | null {
  if (!raw || !raw.trim()) return null;
  const parsed = Number.parseFloat(raw.replace(",", "."));
  return Number.isFinite(parsed) ? parsed : null;
}

export const anamnesisSubmitSchema = anamnesisBaseSchema.extend({
  ageYears: z
    .string()
    .trim()
    .refine((v) => {
      const n = parseNumericField(v);
      return n !== null && n >= 12 && n <= 100;
    }, "Informe sua idade (entre 12 e 100 anos)."),
  weightKg: z
    .string()
    .trim()
    .refine((v) => {
      const n = parseNumericField(v);
      return n !== null && n >= 25 && n <= 350;
    }, "Informe um peso válido em kg."),
  heightCm: z
    .string()
    .trim()
    .refine((v) => {
      const n = parseNumericField(v);
      return n !== null && n >= 110 && n <= 235;
    }, "Informe uma altura válida em cm."),
  goalDetails: z
    .string()
    .trim()
    .min(10, "Descreva seu objetivo principal com pelo menos 10 caracteres."),
  waterLiters: z
    .string()
    .trim()
    .refine((v) => {
      const n = parseNumericField(v);
      return n !== null && n >= 0.2 && n <= 10;
    }, "Informe seu consumo médio diário de água (em litros)."),
  allergiesIntolerances: z
    .string()
    .trim()
    .min(2, "Informe alergias/intolerâncias ou escreva 'Nenhuma'."),
  currentEatingRecall: z
    .string()
    .trim()
    .min(
      20,
      "Descreva seu dia alimentar típico com mais detalhes (mín. 20 caracteres)."
    ),
});

export type AnamnesisStatus = "draft" | "submitted" | "reviewed";

export interface AnamnesisRecord {
  status: AnamnesisStatus;
  answers: AnamnesisAnswers;
  files?: PatientUploadedFile[];
  aiAnalysis?: AiBodyAnalysisResult | null;
  submittedAt: string | null;
  updatedAt: string | null;
}

export function calculateBmi(
  weightKgRaw: string,
  heightCmRaw: string
): number | null {
  const weight = parseNumericField(weightKgRaw);
  const heightCm = parseNumericField(heightCmRaw);
  if (weight === null || heightCm === null) return null;
  if (weight < 25 || weight > 350 || heightCm < 110 || heightCm > 235) {
    return null;
  }
  const heightM = heightCm / 100;
  return Number((weight / (heightM * heightM)).toFixed(1));
}
