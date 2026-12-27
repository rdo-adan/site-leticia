"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Download,
  FileText,
  FolderArchive,
  HeartPulse,
  Loader2,
  MessageCircle,
  Moon,
  Plus,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  Upload,
  Utensils,
} from "lucide-react";
import {
  parseNumericField,
  type ActivityFactorKey,
  type AiBodyAnalysisResult,
  type AlcoholIntake,
  type AnamnesisAnswers,
  type AnamnesisStatus,
  type BiologicalSex,
  type BowelHabit,
  type BudgetStyle,
  type CaffeineIntake,
  type CookingAvailability,
  type DietaryPattern,
  type DietHistory,
  type MealRecallEntry,
  type MealsPerDay,
  type PatientFileCategory,
  type PatientUploadedFile,
  type PeakHungerTime,
  type PrimaryGoal,
  type RecentExams,
  type SleepQuality,
  type SmokingStatus,
  type StressLevel,
  type TrainStatus,
  type WorkRoutine,
  type WorkoutFrequency,
  type WorkoutIntensity,
  type WorkoutTimeOfDay,
} from "@/lib/anamnesis-schema";
import { downloadAnamnesisPdf } from "@/lib/anamnesis-pdf";
import { useLanguage, type Locale } from "@/lib/i18n/context";
import { buildClinicalNutritionReport } from "@/lib/nutrition-calculations";
import { buildAnthropometricResult } from "@/lib/body-photo-estimates";
import {
  PhotoSetupIllustration,
  PoseIllustration,
} from "@/components/patient/PhotoPoseGuide";
import { downloadPatientDossierZip } from "@/lib/patient-dossier-export";
import { buildCompleteWhatsAppDossierMessage } from "@/lib/portal-store";
import { buildWhatsAppUrl, cn } from "@/lib/utils";

interface AnamnesisWizardProps {
  orderId: string;
  planName: string;
  hasLiveConsultation: boolean;
  patientName: string;
  patientEmail: string;
  status: AnamnesisStatus;
  initialAnswers: AnamnesisAnswers;
  initialFiles: PatientUploadedFile[];
  initialAiAnalysis: AiBodyAnalysisResult | null;
  submittedAt: string | null;
  isDemoMode: boolean;
  paymentStatusText?: string;
  nextScheduledAt?: string | null;
  nextMeetingUrl?: string | null;
  onSaved: (
    nextAnswers: AnamnesisAnswers,
    nextStatus: AnamnesisStatus,
    submittedAt: string | null,
    nextFiles: PatientUploadedFile[],
    nextAiAnalysis: AiBodyAnalysisResult | null
  ) => void;
  onBack: () => void;
  onGoToSchedule?: () => void;
}

const CONDITIONS_LIST: Record<Locale, string[]> = {
  "pt-BR": [
    "SOP (Ovários Policísticos)",
    "Resistência à insulina / Pré-diabetes",
    "Diabetes tipo 1 ou 2",
    "Hipotireoidismo / Tireoide",
    "Gastrite / Refluxo",
    "Colesterol / Triglicerídeos altos",
    "Esteatose hepática (gordura no fígado)",
    "Hipertensão arterial",
    "Endometriose",
    "Síndrome do Intestino Irritável / SIBO",
    "Anemia / Ferritina baixa",
    "Deficiência de Vitamina D / B12",
    "Enxaqueca frequente",
    "Ansiedade / Compulsão alimentar",
  ],
  "en-US": [
    "PCOS (Polycystic Ovary Syndrome)",
    "Insulin resistance / Pre-diabetes",
    "Type 1 or 2 Diabetes",
    "Hypothyroidism / Thyroid",
    "Gastritis / Acid reflux",
    "High cholesterol / Triglycerides",
    "Fatty liver (Hepatic steatosis)",
    "High blood pressure",
    "Endometriosis",
    "IBS / SIBO",
    "Anemia / Low ferritin",
    "Vitamin D / B12 deficiency",
    "Frequent migraines",
    "Anxiety / Emotional eating",
  ],
  "es-ES": [
    "SOP (Ovario Poliquístico)",
    "Resistencia a la insulina / Prediabetes",
    "Diabetes tipo 1 o 2",
    "Hipotiroidismo / Tiroides",
    "Gastritis / Reflujo",
    "Colesterol / Triglicéridos altos",
    "Hígado graso (Esteatosis hepática)",
    "Hipertensión arterial",
    "Endometriosis",
    "Síndrome del Intestino Irritable / SIBO",
    "Anemia / Ferritina baja",
    "Déficit de Vitamina D / B12",
    "Migrañas frecuentes",
    "Ansiedad / Alimentación emocional",
  ],
};

const SYMPTOMS_LIST: Record<Locale, string[]> = {
  "pt-BR": [
    "Cansaço / sono forte à tarde",
    "Vontade intensa de doce",
    "Inchaço / retenção de líquido",
    "Gases / estufamento após comer",
    "Azia / queimação / refluxo",
    "Fome forte à noite",
    "Queda de energia nos treinos",
    "Queda de cabelo / unhas fracas",
    "Dor de cabeça frequente",
  ],
  "en-US": [
    "Afternoon fatigue / crash",
    "Strong sugar cravings",
    "Bloating / water retention",
    "Gas / distension after meals",
    "Heartburn / reflux",
    "Strong evening hunger",
    "Low workout energy",
    "Hair loss / brittle nails",
    "Frequent headaches",
  ],
  "es-ES": [
    "Cansancio / sueño por la tarde",
    "Antojos intensos de dulce",
    "Hinchazón / retención de líquidos",
    "Gases / distensión tras comer",
    "Acidez / reflujo",
    "Hambre fuerte por la noche",
    "Falta de energía al entrenar",
    "Caída de cabello / uñas frágiles",
    "Dolor de cabeza frecuente",
  ],
};

const ACTIVITY_OPTIONS: Record<
  Locale,
  Array<{ value: ActivityFactorKey; label: string; desc: string }>
> = {
  "pt-BR": [
    { value: "sedentary", label: "Sedentário (1,2x)", desc: "Pouco ou nenhum exercício" },
    { value: "light", label: "Leve (1,375x)", desc: "Treino leve 1–3 dias/semana" },
    { value: "moderate", label: "Moderado (1,55x)", desc: "Treino moderado 3–5 dias/semana" },
    { value: "active", label: "Ativo (1,725x)", desc: "Treino intenso 6–7 dias/semana" },
    { value: "very_active", label: "Muito Ativo (1,9x)", desc: "Atleta / trabalho físico intenso + treino" },
  ],
  "en-US": [
    { value: "sedentary", label: "Sedentary (1.2x)", desc: "Little or no exercise" },
    { value: "light", label: "Lightly Active (1.375x)", desc: "Light workouts 1–3 days/wk" },
    { value: "moderate", label: "Moderately Active (1.55x)", desc: "Moderate workouts 3–5 days/wk" },
    { value: "active", label: "Very Active (1.725x)", desc: "Hard workouts 6–7 days/wk" },
    { value: "very_active", label: "Athlete (1.9x)", desc: "Intense daily training / physical job" },
  ],
  "es-ES": [
    { value: "sedentary", label: "Sedentario (1,2x)", desc: "Poco o ningún ejercicio" },
    { value: "light", label: "Ligero (1,375x)", desc: "Ejercicio ligero 1–3 días/sem" },
    { value: "moderate", label: "Moderado (1,55x)", desc: "Entrenamiento 3–5 días/sem" },
    { value: "active", label: "Activo (1,725x)", desc: "Entrenamiento intenso 6–7 días/sem" },
    { value: "very_active", label: "Muy Activo (1,9x)", desc: "Atleta / trabajo físico intenso" },
  ],
};

const COPY: Record<
  Locale,
  {
    backToPortal: string;
    title: string;
    subtitle: string;
    stepOf: (curr: number, total: number) => string;
    stepNames: [string, string, string, string, string, string];
    requiredHint: string;
    saveDraft: string;
    saving: string;
    draftSaved: string;
    prevBtn: string;
    nextBtn: string;
    submitBtn: string;
    submitting: string;
    submittedBadge: string;
    submittedTitle: string;
    submittedBodyAsync: string;
    submittedBodyCall: string;
    downloadPdf: string;
    downloadZip: string;
    zipHint: string;
    goSchedule: string;
    reopenDemo: string;
    reportTitle: string;
    reportSubtitle: string;
    sexLabels: Array<{ value: BiologicalSex; label: string }>;
    goals: Array<{ value: PrimaryGoal; label: string }>;
    sleepQualities: Array<{ value: SleepQuality; label: string }>;
    workRoutines: Array<{ value: WorkRoutine; label: string }>;
    stressLevels: Array<{ value: StressLevel; label: string }>;
    trainStatuses: Array<{ value: TrainStatus; label: string }>;
    workoutTimes: Array<{ value: WorkoutTimeOfDay; label: string }>;
    bowelHabits: Array<{ value: BowelHabit; label: string }>;
    recentExamsOpts: Array<{ value: RecentExams; label: string }>;
    cookingOpts: Array<{ value: CookingAvailability; label: string }>;
    photoSlots: Array<{
      category: "photo_front" | "photo_side" | "photo_back";
      title: string;
      tip: string;
    }>;
    analyzeBtn: string;
    analyzingBtn: string;
    examsUploadTitle: string;
    examsUploadSub: string;
    privacyConsentLabel: string;
    skipPhotosLabel: string;
    photoGuideTitle: string;
    photoGuideBody: string;
    noneQuickBtn: string;
    errors: {
      age: string;
      weight: string;
      height: string;
      goalDetails: string;
      water: string;
      allergies: string;
      recall: string;
      photoStep: string;
      analyzeNeedData: string;
    };
  }
> = {
  "pt-BR": {
    backToPortal: "Voltar ao Painel do Paciente",
    title: "Questionário Clínico & Avaliação Fotográfica",
    subtitle:
      "Campos com * são obrigatórios para gerar seu Relatório Clínico completo (IMC, TMB, GET, Macros, % de Gordura, RCQ, RCE e Idade Metabólica) com logo, gráficos e lista estruturada para a Dra. Letícia.",
    stepOf: (c, t) => `Etapa ${c} de ${t}`,
    stepNames: [
      "Perfil e Medidas",
      "Rotina e Sono",
      "Treinos e GET",
      "Saúde Clínica",
      "Alimentação",
      "Fotos & Exames",
    ],
    requiredHint: "* Campo obrigatório",
    saveDraft: "Salvar rascunho",
    saving: "Salvando...",
    draftSaved: "Rascunho salvo com sucesso!",
    prevBtn: "Voltar",
    nextBtn: "Próxima etapa",
    submitBtn: "Finalizar e Gerar Pasta Clínica",
    submitting: "Gerando dossiê...",
    submittedBadge: "Dossiê Clínico Gerado",
    submittedTitle: "Anamnese enviada e pasta da Dra. Letícia pronta!",
    submittedBodyAsync:
      "Todos os seus índices clínicos, respostas e arquivos já foram consolidados para a Dra. Letícia elaborar seu plano alimentar no app DietSystem (até 5 dias úteis).",
    submittedBodyCall:
      "Todos os seus índices clínicos, análise fotográfica e arquivos estão consolidados para sua consulta ao vivo! Agora você já pode agendar seu horário.",
    downloadPdf: "Baixar Relatório Clínico (.PDF)",
    downloadZip: "Baixar Pasta Completa do Paciente (.ZIP)",
    zipHint:
      "Contém: Relatório PDF completo + Dados JSON + Resumo para prontuário DietSystem (.TXT) + pastas fotos/ e exames/.",
    goSchedule: "Agendar minha consulta agora",
    reopenDemo: "Editar novamente (Modo Demo)",
    reportTitle: "Relatório de Índices Nutricionais (Referência DietSystem)",
    reportSubtitle:
      "Cálculos clínicos extraídos automaticamente das suas medidas, rotina e análise fotográfica para apoiar a avaliação da Dra. Letícia.",
    sexLabels: [
      { value: "female", label: "Feminino" },
      { value: "male", label: "Masculino" },
    ],
    goals: [
      { value: "emagrecimento", label: "Emagrecimento sustentável" },
      { value: "hipertrofia", label: "Hipertrofia / Ganho de massa" },
      { value: "recomposicao", label: "Recomposição corporal" },
      { value: "saude_mulher", label: "Saúde da mulher / Hormonal" },
      { value: "saude_metabolica", label: "Melhora de exames / Saúde metabólica" },
      { value: "saude_intestinal", label: "Saúde intestinal / Desinchar" },
      { value: "reeducacao", label: "Reeducação alimentar e energia" },
      { value: "performance", label: "Performance esportiva" },
      { value: "gestacao_pos_parto", label: "Gestação / Pós-parto / Amamentação" },
      { value: "manutencao", label: "Manutenção de peso e constância" },
    ],
    sleepQualities: [
      { value: "otima", label: "Ótima (acordo descansado)" },
      { value: "regular", label: "Regular" },
      { value: "poucas_horas", label: "Durmo bem, mas poucas horas (< 6h)" },
      { value: "acorda_cansado", label: "Durmo bastante, mas acordo cansado" },
      { value: "fragmentado", label: "Acordo várias vezes à noite" },
      { value: "ruim", label: "Ruim / Insônia frequente" },
    ],
    workRoutines: [
      { value: "escritorio", label: "Escritório / Presencial (maior parte sentado)" },
      { value: "home_office", label: "Home Office / Trabalho remoto" },
      { value: "em_pe", label: "Maior parte do dia em pé / Em movimento" },
      { value: "turnos", label: "Plantões / Escalas / Turnos alternados" },
      { value: "noturno", label: "Trabalho noturno / Madrugada" },
      { value: "viagens", label: "Viagens frequentes / Trabalho externo" },
      { value: "casa_filhos", label: "Rotina com casa / cuidados com filhos" },
      { value: "estudante", label: "Estudante / Rotina acadêmica flexível" },
    ],
    stressLevels: [
      { value: "baixo", label: "Baixo" },
      { value: "moderado", label: "Moderado" },
      { value: "alto", label: "Alto" },
      { value: "muito_alto", label: "Muito alto" },
    ],
    trainStatuses: [
      { value: "sim", label: "Sim, academia / treino regular" },
      { value: "treino_casa", label: "Treino em casa / aulas online" },
      { value: "esporte_recreativo", label: "Esporte recreativo / caminhadas" },
      { value: "retomando", label: "Estou retomando agora" },
      { value: "nao", label: "Não treino no momento" },
    ],
    workoutTimes: [
      { value: "manha_jejum", label: "Manhã (em jejum)" },
      { value: "manha_pos_cafe", label: "Manhã (após café)" },
      { value: "almoco", label: "Horário de almoço" },
      { value: "tarde", label: "Tarde" },
      { value: "noite", label: "Noite" },
      { value: "variavel", label: "Varia conforme o dia / escala" },
      { value: "nao_treina", label: "Não se aplica" },
    ],
    bowelHabits: [
      { value: "diario_normal", label: "Diário e confortável" },
      { value: "cada_2_3_dias", label: "A cada 2–3 dias (com esforço)" },
      { value: "ressecado", label: "Ressecado / Preso (mais de 3 dias)" },
      { value: "solto", label: "Solto / Amolecido / Diarreia frequente" },
      { value: "gases_estufamento", label: "Diário, mas com muitos gases / estufamento" },
      { value: "irregular", label: "Irregular / Alterna entre preso e solto" },
    ],
    recentExamsOpts: [
      { value: "sim_6_meses", label: "Sim, nos últimos 6 meses" },
      { value: "sim_1_ano", label: "Sim, há cerca de 1 ano" },
      { value: "mais_1_ano", label: "Sim, mas há mais de 1 ano" },
      { value: "nao_tenho", label: "Não tenho exames recentes" },
    ],
    cookingOpts: [
      {
        value: "cozinha_diario",
        label: "Cozinho todos os dias (comida fresca na hora)",
      },
      {
        value: "preparo_semanal_base",
        label: "Faço comida para a semana toda em panelas/potes maiores (monto o prato na hora, não marmitas prontas)",
      },
      {
        value: "marmitas_semana",
        label: "Preparo marmitas individuais prontas para a semana",
      },
      {
        value: "outra_pessoa_cozinha",
        label: "Outra pessoa cozinha em casa (familiar, cônjuge ou cozinheira)",
      },
      {
        value: "compra_marmitas",
        label: "Compro marmitas prontas / fit congeladas",
      },
      {
        value: "restaurante_trabalho",
        label: "Almoço em restaurante / self-service / refeitório e como em casa à noite",
      },
      {
        value: "come_fora",
        label: "Como fora ou peço delivery na maior parte das refeições",
      },
      {
        value: "misto",
        label: "Rotina mista / varia muito ao longo da semana",
      },
    ],
    photoSlots: [
      {
        category: "photo_front",
        title: "Foto Frontal (Frente)",
        tip: "Corpo inteiro (cabeça aos pés), braços levemente afastados do tronco, pés alinhados na largura do quadril.",
      },
      {
        category: "photo_side",
        title: "Foto Lateral (Perfil)",
        tip: "De lado, braços ao longo do corpo, postura natural e sem contrair o abdômen.",
      },
      {
        category: "photo_back",
        title: "Foto Posterior (Costas)",
        tip: "De costas, mesma pose da foto frontal, cabelo preso se longo.",
      },
    ],
    analyzeBtn: "Analisar fotos e medidas",
    analyzingBtn: "Analisando fotos e proporções...",
    examsUploadTitle: "Exames Laboratoriais ou Bioimpedância (opcional)",
    examsUploadSub:
      "Envie PDF, JPG ou PNG dos seus exames de sangue recentes — eles serão salvos automaticamente na sua pasta clínica.",
    privacyConsentLabel:
      "Autorizo o armazenamento sigiloso (LGPD) das minhas fotos e exames exclusivamente para minha avaliação nutricional com a Dra. Letícia Cabeça, incluindo a leitura qualitativa das fotos por ferramenta de IA contratada. As fotos nunca serão usadas em divulgação, e posso pedir a exclusão a qualquer momento.",
    skipPhotosLabel:
      "Prefiro não enviar fotos corporais agora (seguir apenas com as medidas informadas).",
    photoGuideTitle: "Privacidade e Protocolo Fotográfico Clínico",
    photoGuideBody:
      "Suas fotos ficam em pasta privada (acesso exclusivo seu e da Dra. Letícia) e nunca são usadas em divulgação. Para fotos comparáveis: roupa justa de treino ou de banho; celular apoiado na altura da cintura, na vertical e sem inclinar, a uns 2 a 3 metros (use o temporizador ou peça ajuda); parede lisa e clara atrás, luz uniforme, sem filtro; o rosto pode ficar de fora. Repita as mesmas condições nas reavaliações. A IA só confere a qualidade das fotos e descreve a distribuição corporal; os números vêm das suas medidas com fita.",
    noneQuickBtn: "Marcar como 'Nenhuma'",
    errors: {
      age: "Informe sua idade (entre 12 e 100 anos).",
      weight: "Informe um peso válido em kg (ex.: 65.5).",
      height: "Informe uma altura válida em cm (ex.: 165).",
      goalDetails: "Descreva seu objetivo com pelo menos 10 caracteres.",
      water: "Informe seu consumo médio diário de água em litros (ex.: 2.0).",
      allergies: "Informe alergias/intolerâncias ou clique em 'Marcar como Nenhuma'.",
      recall: "Descreva um dia alimentar típico (mín. 20 caracteres).",
      photoStep:
        "Para continuar, autorize o termo de privacidade das fotos/arquivos anexados OU marque que prefere enviar fotos depois.",
      analyzeNeedData:
        "Envie ao menos 1 foto corporal e confira se idade, peso e altura foram preenchidos na Etapa 1.",
    },
  },
  "en-US": {
    backToPortal: "Back to Patient Portal",
    title: "Clinical Intake & Photographic Assessment",
    subtitle:
      "Fields marked with * are required to calculate your full Clinical Nutrition Report (BMI, BMR, TDEE, Macros, Body Fat %, WHR, WHtR & Metabolic Age) and assemble your patient dossier.",
    stepOf: (c, t) => `Step ${c} of ${t}`,
    stepNames: [
      "Profile & Metrics",
      "Routine & Sleep",
      "Workouts & TDEE",
      "Clinical Health",
      "Nutrition",
      "Photos & Labs",
    ],
    requiredHint: "* Required field",
    saveDraft: "Save draft",
    saving: "Saving...",
    draftSaved: "Draft saved successfully!",
    prevBtn: "Back",
    nextBtn: "Next step",
    submitBtn: "Submit & Build Clinical Dossier",
    submitting: "Building dossier...",
    submittedBadge: "Clinical Dossier Ready",
    submittedTitle: "Intake submitted & Dr. Letícia's patient folder is ready!",
    submittedBodyAsync:
      "All your clinical indices, answers, and files are consolidated for Dr. Letícia to design your meal plan in DietSystem (within 5 business days).",
    submittedBodyCall:
      "All your clinical indices, AI photo assessment, and files are ready for your live video consultation! You can book your time slot now.",
    downloadPdf: "Download Clinical Report (.PDF)",
    downloadZip: "Download Full Patient Folder (.ZIP)",
    zipHint:
      "Includes: Full PDF Report + Structured JSON + DietSystem Notes (.TXT) + fotos/ and exames/ folders.",
    goSchedule: "Book my consultation now",
    reopenDemo: "Edit again (Demo Mode)",
    reportTitle: "Clinical Nutrition Indices Report (DietSystem Reference)",
    reportSubtitle:
      "Automatically calculated from your measurements, lifestyle, and photo analysis to assist Dr. Letícia's clinical evaluation.",
    sexLabels: [
      { value: "female", label: "Female" },
      { value: "male", label: "Male" },
    ],
    goals: [
      { value: "emagrecimento", label: "Sustainable fat loss" },
      { value: "hipertrofia", label: "Muscle gain / Hypertrophy" },
      { value: "recomposicao", label: "Body recomposition" },
      { value: "saude_mulher", label: "Women's & hormonal health" },
      { value: "saude_metabolica", label: "Lab markers / Metabolic health" },
      { value: "saude_intestinal", label: "Gut health & less bloating" },
      { value: "reeducacao", label: "Healthy habits & energy" },
      { value: "performance", label: "Sports performance" },
      { value: "gestacao_pos_parto", label: "Pregnancy / Postpartum / Nursing" },
      { value: "manutencao", label: "Weight maintenance" },
    ],
    sleepQualities: [
      { value: "otima", label: "Great (wake up rested)" },
      { value: "regular", label: "Fair" },
      { value: "poucas_horas", label: "Sleep well, but too few hours (< 6h)" },
      { value: "acorda_cansado", label: "Sleep long, still wake up tired" },
      { value: "fragmentado", label: "Wake up several times" },
      { value: "ruim", label: "Poor / Frequent insomnia" },
    ],
    workRoutines: [
      { value: "escritorio", label: "In-office / Seated" },
      { value: "home_office", label: "Remote / Work from home" },
      { value: "em_pe", label: "Mostly standing / Active job" },
      { value: "turnos", label: "Shift work / Rotating schedule" },
      { value: "noturno", label: "Night shift" },
      { value: "viagens", label: "Frequent travel / Field work" },
      { value: "casa_filhos", label: "Home & childcare routine" },
      { value: "estudante", label: "Student / Flexible schedule" },
    ],
    stressLevels: [
      { value: "baixo", label: "Low" },
      { value: "moderado", label: "Moderate" },
      { value: "alto", label: "High" },
      { value: "muito_alto", label: "Very high" },
    ],
    trainStatuses: [
      { value: "sim", label: "Yes, gym / regular workouts" },
      { value: "treino_casa", label: "Home workouts / online classes" },
      { value: "esporte_recreativo", label: "Recreational sports / walking" },
      { value: "retomando", label: "Getting back into it now" },
      { value: "nao", label: "Not training right now" },
    ],
    workoutTimes: [
      { value: "manha_jejum", label: "Morning (fasted)" },
      { value: "manha_pos_cafe", label: "Morning (after breakfast)" },
      { value: "almoco", label: "Midday / Lunch" },
      { value: "tarde", label: "Afternoon" },
      { value: "noite", label: "Evening" },
      { value: "variavel", label: "Varies day by day" },
      { value: "nao_treina", label: "Not applicable" },
    ],
    bowelHabits: [
      { value: "diario_normal", label: "Daily and comfortable" },
      { value: "cada_2_3_dias", label: "Every 2–3 days" },
      { value: "ressecado", label: "Constipated (3+ days)" },
      { value: "solto", label: "Loose stools" },
      { value: "gases_estufamento", label: "Daily, with frequent gas/bloating" },
      { value: "irregular", label: "Irregular / Alternating" },
    ],
    recentExamsOpts: [
      { value: "sim_6_meses", label: "Yes, within last 6 months" },
      { value: "sim_1_ano", label: "Yes, about 1 year ago" },
      { value: "mais_1_ano", label: "Yes, over 1 year ago" },
      { value: "nao_tenho", label: "No recent blood tests" },
    ],
    cookingOpts: [
      { value: "cozinha_diario", label: "Cook fresh daily" },
      {
        value: "preparo_semanal_base",
        label: "Batch cook bases for the week (assemble plates fresh, not boxed meals)",
      },
      { value: "marmitas_semana", label: "Prep individual meal boxes for the week" },
      { value: "outra_pessoa_cozinha", label: "Someone else cooks at home" },
      { value: "compra_marmitas", label: "Buy pre-made / frozen healthy meals" },
      {
        value: "restaurante_trabalho",
        label: "Eat lunch at cafeteria/restaurant & dinner at home",
      },
      { value: "come_fora", label: "Mostly eat out / delivery" },
      { value: "misto", label: "Mixed / varies throughout the week" },
    ],
    photoSlots: [
      {
        category: "photo_front",
        title: "Front Photo",
        tip: "Full body (head to feet), arms slightly away from the torso, feet hip-width apart.",
      },
      {
        category: "photo_side",
        title: "Side Profile Photo",
        tip: "Sideways, arms along the body, natural posture without pulling the belly in.",
      },
      {
        category: "photo_back",
        title: "Back Photo",
        tip: "Facing away, same pose as the front photo, hair tied up if long.",
      },
    ],
    analyzeBtn: "Analyze photos & measurements",
    analyzingBtn: "Analyzing photos & proportions...",
    examsUploadTitle: "Lab Results or Bioimpedance (optional)",
    examsUploadSub:
      "Upload PDF, JPG, or PNG of recent blood labs — saved automatically inside your private clinical folder.",
    privacyConsentLabel:
      "I authorize private storage (LGPD) of my photos and exams exclusively for my nutritional assessment with Dr. Letícia Cabeça, including a qualitative reading of the photos by a contracted AI tool. Photos are never used for marketing, and I may request deletion at any time.",
    skipPhotosLabel:
      "I prefer not to upload body photos right now (continue with measurements only).",
    photoGuideTitle: "Clinical Privacy & Photo Protocol",
    photoGuideBody:
      "Your photos stay in a private folder (only you and Dr. Letícia) and are never used for marketing. For comparable photos: fitted workout clothes or swimwear; phone propped at waist height, upright and level, about 2–3 m away (use the timer or ask for help); plain light wall, even lighting, no filters; your face may be left out. Repeat the same setup at follow-ups. The AI only checks photo quality and describes body distribution; numbers come from your tape measurements.",
    noneQuickBtn: "Set as 'None'",
    errors: {
      age: "Please enter your age (12 to 100).",
      weight: "Please enter a valid weight in kg.",
      height: "Please enter a valid height in cm.",
      goalDetails: "Please describe your goal (at least 10 characters).",
      water: "Please enter your average daily water intake in liters.",
      allergies: "Enter allergies/intolerances or click 'Set as None'.",
      recall: "Please describe a typical eating day (at least 20 characters).",
      photoStep:
        "Please accept the privacy consent for attached files OR check 'prefer not to upload photos right now'.",
      analyzeNeedData:
        "Upload at least 1 body photo and make sure age, weight, and height are filled in Step 1.",
    },
  },
  "es-ES": {
    backToPortal: "Volver al Área de Paciente",
    title: "Cuestionario Clínico & Evaluación Fotográfica",
    subtitle:
      "Los campos con * son obligatorios para generar tu Informe Clínico completo (IMC, TMB, GET, Macros, % Grasa, ICC, ICA y Edad Metabólica) y la carpeta de la Dra. Letícia.",
    stepOf: (c, t) => `Paso ${c} de ${t}`,
    stepNames: [
      "Perfil y Medidas",
      "Rutina y Sueño",
      "Entreno y GET",
      "Salud Clínica",
      "Alimentación",
      "Fotos y Analíticas",
    ],
    requiredHint: "* Campo obligatorio",
    saveDraft: "Guardar borrador",
    saving: "Guardando...",
    draftSaved: "¡Borrador guardado correctamente!",
    prevBtn: "Anterior",
    nextBtn: "Siguiente paso",
    submitBtn: "Finalizar y Generar Carpeta Clínica",
    submitting: "Generando dossier...",
    submittedBadge: "Dossier Clínico Listo",
    submittedTitle: "¡Anamnesis enviada y carpeta de la Dra. Letícia lista!",
    submittedBodyAsync:
      "Todos tus índices clínicos, respuestas y archivos están listos para que la Dra. Letícia diseñe tu plan en DietSystem (hasta 5 días laborables).",
    submittedBodyCall:
      "Todos tus índices clínicos, análisis fotográfico y archivos están listos para tu consulta online. Ahora puedes reservar tu cita.",
    downloadPdf: "Descargar Informe Clínico (.PDF)",
    downloadZip: "Descargar Carpeta Completa del Paciente (.ZIP)",
    zipHint:
      "Incluye: Informe PDF completo + Datos JSON + Resumen DietSystem (.TXT) + carpetas fotos/ y exames/.",
    goSchedule: "Reservar mi consulta ahora",
    reopenDemo: "Editar de nuevo (Modo Demo)",
    reportTitle: "Informe de Índices Nutricionales (Referencia DietSystem)",
    reportSubtitle:
      "Calculados automáticamente a partir de tus medidas, hábitos y análisis fotográfico para apoyar la consulta de la Dra. Letícia.",
    sexLabels: [
      { value: "female", label: "Femenino" },
      { value: "male", label: "Masculino" },
    ],
    goals: [
      { value: "emagrecimento", label: "Pérdida de grasa sostenible" },
      { value: "hipertrofia", label: "Hipertrofia / Masa muscular" },
      { value: "recomposicao", label: "Recomposición corporal" },
      { value: "saude_mulher", label: "Salud femenina y hormonal" },
      { value: "saude_metabolica", label: "Mejorar analíticas / Salud metabólica" },
      { value: "saude_intestinal", label: "Salud intestinal / Menos hinchazón" },
      { value: "reeducacao", label: "Reeducación alimentaria y energía" },
      { value: "performance", label: "Rendimiento deportivo" },
      { value: "gestacao_pos_parto", label: "Embarazo / Posparto / Lactancia" },
      { value: "manutencao", label: "Mantenimiento de peso" },
    ],
    sleepQualities: [
      { value: "otima", label: "Excelente (descanso bien)" },
      { value: "regular", label: "Regular" },
      { value: "poucas_horas", label: "Duermo bien, pero pocas horas (< 6h)" },
      { value: "acorda_cansado", label: "Duermo bastante, pero despierto cansado" },
      { value: "fragmentado", label: "Me despierto varias veces" },
      { value: "ruim", label: "Mala / Insomnio frecuente" },
    ],
    workRoutines: [
      { value: "escritorio", label: "Oficina / Presencial" },
      { value: "home_office", label: "Teletrabajo" },
      { value: "em_pe", label: "Mayormente de pie / Activo" },
      { value: "turnos", label: "Turnos / Guardias" },
      { value: "noturno", label: "Turno nocturno" },
      { value: "viagens", label: "Viajes frecuentes / Externo" },
      { value: "casa_filhos", label: "Hogar y cuidado familiar" },
      { value: "estudante", label: "Estudiante / Horario flexible" },
    ],
    stressLevels: [
      { value: "baixo", label: "Bajo" },
      { value: "moderado", label: "Moderado" },
      { value: "alto", label: "Alto" },
      { value: "muito_alto", label: "Muy alto" },
    ],
    trainStatuses: [
      { value: "sim", label: "Sí, gimnasio / entreno regular" },
      { value: "treino_casa", label: "Entreno en casa / online" },
      { value: "esporte_recreativo", label: "Deporte recreativo / caminatas" },
      { value: "retomando", label: "Estoy retomándolo ahora" },
      { value: "nao", label: "No entreno actualmente" },
    ],
    workoutTimes: [
      { value: "manha_jejum", label: "Mañana (en ayunas)" },
      { value: "manha_pos_cafe", label: "Mañana (tras desayunar)" },
      { value: "almoco", label: "Mediodía" },
      { value: "tarde", label: "Tarde" },
      { value: "noite", label: "Noche" },
      { value: "variavel", label: "Varía según el día" },
      { value: "nao_treina", label: "No aplica" },
    ],
    bowelHabits: [
      { value: "diario_normal", label: "Diario y cómodo" },
      { value: "cada_2_3_dias", label: "Cada 2–3 días" },
      { value: "ressecado", label: "Estreñimiento (3+ días)" },
      { value: "solto", label: "Heces blandas" },
      { value: "gases_estufamento", label: "Diario, pero con gases / hinchazón" },
      { value: "irregular", label: "Irregular / Alterno" },
    ],
    recentExamsOpts: [
      { value: "sim_6_meses", label: "Sí, últimos 6 meses" },
      { value: "sim_1_ano", label: "Sí, hace aprox. 1 año" },
      { value: "mais_1_ano", label: "Sí, hace más de 1 año" },
      { value: "nao_tenho", label: "No tengo analíticas recientes" },
    ],
    cookingOpts: [
      { value: "cozinha_diario", label: "Cocino a diario (comida fresca)" },
      {
        value: "preparo_semanal_base",
        label: "Cocino bases para toda la semana (monto el plato al momento, no tuppers individuales)",
      },
      { value: "marmitas_semana", label: "Preparo tuppers individuales para la semana" },
      { value: "outra_pessoa_cozinha", label: "Otra persona cocina en casa" },
      { value: "compra_marmitas", label: "Compro platos preparados / congelados" },
      {
        value: "restaurante_trabalho",
        label: "Almuerzo en restaurante/comedor y ceno en casa",
      },
      { value: "come_fora", label: "Como fuera / a domicilio casi siempre" },
      { value: "misto", label: "Mixto / varía durante la semana" },
    ],
    photoSlots: [
      {
        category: "photo_front",
        title: "Foto Frontal",
        tip: "Cuerpo entero (cabeza a pies), brazos levemente separados del tronco, pies a la anchura de la cadera.",
      },
      {
        category: "photo_side",
        title: "Foto Lateral (Perfil)",
        tip: "De perfil, brazos a lo largo del cuerpo, postura natural sin contraer el abdomen.",
      },
      {
        category: "photo_back",
        title: "Foto Posterior (Espalda)",
        tip: "De espaldas, misma pose que la foto frontal, cabello recogido si es largo.",
      },
    ],
    analyzeBtn: "Analizar fotos y medidas",
    analyzingBtn: "Analizando fotos y proporciones...",
    examsUploadTitle: "Analíticas de Sangre o Bioimpedancia (opcional)",
    examsUploadSub:
      "Sube PDF, JPG o PNG de tus analíticas recientes — se guardan automáticamente en tu carpeta clínica privada.",
    privacyConsentLabel:
      "Autorizo el almacenamiento confidencial (LGPD) de mis fotos y analíticas exclusivamente para mi evaluación nutricional con la Dra. Letícia Cabeça, incluida una lectura cualitativa de las fotos por una herramienta de IA contratada. Las fotos nunca se usan en divulgación y puedo pedir su eliminación en cualquier momento.",
    skipPhotosLabel:
      "Prefiero no subir fotos corporales ahora (continuar solo con las medidas).",
    photoGuideTitle: "Privacidad y Protocolo Fotográfico Clínico",
    photoGuideBody:
      "Tus fotos quedan en una carpeta privada (solo tú y la Dra. Letícia) y nunca se usan en divulgación. Para fotos comparables: ropa deportiva ajustada o traje de baño; móvil apoyado a la altura de la cintura, vertical y sin inclinar, a unos 2–3 m (usa el temporizador o pide ayuda); pared lisa y clara, luz uniforme, sin filtros; la cara puede quedar fuera. Repite las mismas condiciones en las reevaluaciones. La IA solo revisa la calidad de las fotos y describe la distribución corporal; los números salen de tus medidas con cinta.",
    noneQuickBtn: "Marcar como 'Ninguna'",
    errors: {
      age: "Indica tu edad (entre 12 y 100 años).",
      weight: "Indica un peso válido en kg.",
      height: "Indica una estatura válida en cm.",
      goalDetails: "Describe tu objetivo con al menos 10 caracteres.",
      water: "Indica tu consumo diario de agua en litros.",
      allergies: "Indica alergias/intolerancias o pulsa 'Marcar como Ninguna'.",
      recall: "Describe un día típico de alimentación (mín. 20 caracteres).",
      photoStep:
        "Para continuar, acepta el consentimiento de privacidad o marca que prefieres enviar fotos después.",
      analyzeNeedData:
        "Sube al menos 1 foto corporal y verifica que edad, peso y estatura estén completos en el Paso 1.",
    },
  },
};

const STEP_ICONS = [Target, Moon, Activity, HeartPulse, Utensils, Camera];

/** Comprime imagens de celular no navegador para manter upload rápido e leve (~150KB) */
async function fileToOptimizedDataUrl(file: File): Promise<{
  dataUrl: string;
  mimeType: string;
}> {
  if (!file.type.startsWith("image/")) {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Falha ao ler arquivo."));
      reader.readAsDataURL(file);
    });
    return { dataUrl, mimeType: file.type };
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1080;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve({ dataUrl: String(reader.result), mimeType: file.type });
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const compressed = canvas.toDataURL("image/jpeg", 0.82);
        resolve({ dataUrl: compressed, mimeType: "image/jpeg" });
      };
      img.onerror = () => reject(new Error("Imagem inválida."));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error("Falha ao ler imagem."));
    reader.readAsDataURL(file);
  });
}

const MEAL_PRESETS: Record<
  MealsPerDay,
  Array<{ label: string; time: string }>
> = {
  "2": [
    { label: "1ª Refeição (Ex.: Almoço / Café reforçado)", time: "12:00" },
    { label: "2ª Refeição (Ex.: Jantar)", time: "19:30" },
  ],
  "3": [
    { label: "Café da Manhã", time: "07:30" },
    { label: "Almoço", time: "12:30" },
    { label: "Jantar", time: "20:00" },
  ],
  "4": [
    { label: "Café da Manhã", time: "07:30" },
    { label: "Almoço", time: "12:30" },
    { label: "Lanche da Tarde", time: "16:30" },
    { label: "Jantar", time: "20:00" },
  ],
  "5": [
    { label: "Café da Manhã", time: "07:30" },
    { label: "Lanche da Manhã", time: "10:00" },
    { label: "Almoço", time: "12:30" },
    { label: "Lanche da Tarde", time: "16:30" },
    { label: "Jantar", time: "20:00" },
  ],
  "6": [
    { label: "Café da Manhã", time: "07:30" },
    { label: "Lanche da Manhã", time: "10:00" },
    { label: "Almoço", time: "12:30" },
    { label: "Lanche da Tarde", time: "16:30" },
    { label: "Jantar", time: "20:00" },
    { label: "Ceia", time: "22:00" },
  ],
  variavel: [
    { label: "1ª Refeição", time: "08:00" },
    { label: "2ª Refeição", time: "13:00" },
    { label: "3ª Refeição", time: "20:00" },
  ],
};

function syncMealSlots(
  mealsPerDay: MealsPerDay,
  current: MealRecallEntry[]
): MealRecallEntry[] {
  const presets = MEAL_PRESETS[mealsPerDay];
  if (mealsPerDay === "variavel" && current.length > 0) {
    return current;
  }
  return presets.map((p, idx) => ({
    label: p.label,
    time: current[idx]?.time || p.time,
    description: current[idx]?.description || "",
  }));
}

function serializeMealRecall(entries: MealRecallEntry[]): string {
  return entries
    .map(
      (m, idx) =>
        `Refeição ${idx + 1} (${m.label}${m.time ? ` - ${m.time}` : ""}): ${m.description.trim()}`
    )
    .filter((line) => !line.endsWith(":"))
    .join(" | ");
}

export function AnamnesisWizard({
  orderId,
  planName,
  hasLiveConsultation,
  patientName,
  patientEmail,
  status,
  initialAnswers,
  initialFiles,
  initialAiAnalysis,
  submittedAt,
  isDemoMode,
  paymentStatusText = "Confirmado",
  nextScheduledAt = null,
  nextMeetingUrl = null,
  onSaved,
  onBack,
  onGoToSchedule,
}: AnamnesisWizardProps) {
  const { locale } = useLanguage();
  const ui = COPY[locale];
  const conditions = CONDITIONS_LIST[locale];
  const symptoms = SYMPTOMS_LIST[locale];
  const activityOpts = ACTIVITY_OPTIONS[locale];

  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<AnamnesisAnswers>(() => {
    const initialMeals =
      initialAnswers.mealRecallEntries &&
      initialAnswers.mealRecallEntries.length > 0
        ? initialAnswers.mealRecallEntries
        : syncMealSlots(initialAnswers.mealsPerDay || "4", []);
    return {
      ...initialAnswers,
      dietaryPattern:
        initialAnswers.dietaryPattern === "onivoro"
          ? "como_de_tudo"
          : initialAnswers.dietaryPattern || "como_de_tudo",
      mealRecallEntries: initialMeals,
    };
  });
  const [files, setFiles] = useState<PatientUploadedFile[]>(initialFiles);
  const [aiAnalysis, setAiAnalysis] = useState<AiBodyAnalysisResult | null>(
    initialAiAnalysis
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [editingOverride, setEditingOverride] = useState(false);
  const [busyAction, setBusyAction] = useState<"draft" | "submit" | null>(null);
  const [analyzingAi, setAnalyzingAi] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [downloadingType, setDownloadingType] = useState<"pdf" | "zip" | null>(
    null
  );
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const isLockedSubmitted =
    (status === "submitted" || status === "reviewed") && !editingOverride;

  const liveReport = useMemo(
    () => buildClinicalNutritionReport(answers, aiAnalysis),
    [answers, aiAnalysis]
  );

  const bodyPhotos = useMemo(
    () => files.filter((f) => f.category !== "lab_exam"),
    [files]
  );
  const labExams = useMemo(
    () => files.filter((f) => f.category === "lab_exam"),
    [files]
  );

  const updateField = <K extends keyof AnamnesisAnswers>(
    key: K,
    value: AnamnesisAnswers[K]
  ) => {
    setAnswers((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
    setFeedback(null);
  };

  const handleMealsPerDayChange = (nextCount: MealsPerDay) => {
    setAnswers((prev) => {
      const nextEntries = syncMealSlots(nextCount, prev.mealRecallEntries ?? []);
      return {
        ...prev,
        mealsPerDay: nextCount,
        mealRecallEntries: nextEntries,
        currentEatingRecall: serializeMealRecall(nextEntries),
      };
    });
    setFieldErrors((prev) => {
      const copy = { ...prev };
      delete copy.currentEatingRecall;
      return copy;
    });
    setFeedback(null);
  };

  const handleMealEntryChange = (
    idx: number,
    field: "label" | "time" | "description",
    value: string
  ) => {
    setAnswers((prev) => {
      const nextEntries = (prev.mealRecallEntries ?? []).map((entry, i) =>
        i === idx ? { ...entry, [field]: value } : entry
      );
      return {
        ...prev,
        mealRecallEntries: nextEntries,
        currentEatingRecall: serializeMealRecall(nextEntries),
      };
    });
    setFieldErrors((prev) => {
      if (!prev.currentEatingRecall) return prev;
      const copy = { ...prev };
      delete copy.currentEatingRecall;
      return copy;
    });
    setFeedback(null);
  };

  const handleAddVariableMeal = () => {
    setAnswers((prev) => {
      const list = prev.mealRecallEntries ?? [];
      if (list.length >= 8) return prev;
      const nextEntries = [
        ...list,
        { label: `${list.length + 1}ª Refeição`, time: "", description: "" },
      ];
      return {
        ...prev,
        mealRecallEntries: nextEntries,
        currentEatingRecall: serializeMealRecall(nextEntries),
      };
    });
  };

  const handleRemoveVariableMeal = (idx: number) => {
    setAnswers((prev) => {
      const list = prev.mealRecallEntries ?? [];
      if (list.length <= 1) return prev;
      const nextEntries = list.filter((_, i) => i !== idx);
      return {
        ...prev,
        mealRecallEntries: nextEntries,
        currentEatingRecall: serializeMealRecall(nextEntries),
      };
    });
  };

  const toggleCondition = (label: string) => {
    setAnswers((prev) => {
      const exists = prev.diagnosedConditions.includes(label);
      return {
        ...prev,
        diagnosedConditions: exists
          ? prev.diagnosedConditions.filter((c) => c !== label)
          : [...prev.diagnosedConditions, label],
      };
    });
  };

  const toggleSymptom = (label: string) => {
    setAnswers((prev) => {
      const list = prev.frequentSymptoms ?? [];
      const exists = list.includes(label);
      return {
        ...prev,
        frequentSymptoms: exists
          ? list.filter((s) => s !== label)
          : [...list, label],
      };
    });
  };

  const validateStep = (targetStep: number): Record<string, string> => {
    const errs: Record<string, string> = {};

    if (targetStep === 0) {
      const age = parseNumericField(answers.ageYears);
      const weight = parseNumericField(answers.weightKg);
      const height = parseNumericField(answers.heightCm);
      if (age === null || age < 12 || age > 100) errs.ageYears = ui.errors.age;
      if (weight === null || weight < 25 || weight > 350)
        errs.weightKg = ui.errors.weight;
      if (height === null || height < 110 || height > 235)
        errs.heightCm = ui.errors.height;
      if (answers.goalDetails.trim().length < 10)
        errs.goalDetails = ui.errors.goalDetails;
    }

    if (targetStep === 1) {
      const water = parseNumericField(answers.waterLiters);
      if (water === null || water < 0.2 || water > 10) {
        errs.waterLiters = ui.errors.water;
      }
    }

    if (targetStep === 3) {
      if (answers.allergiesIntolerances.trim().length < 2) {
        errs.allergiesIntolerances = ui.errors.allergies;
      }
    }

    if (targetStep === 4) {
      const entries = answers.mealRecallEntries ?? [];
      const hasMissingMeal =
        entries.length === 0 ||
        entries.some((m) => m.description.trim().length < 3);
      if (hasMissingMeal) {
        errs.currentEatingRecall = `Preencha o que você costuma comer em todas as ${entries.length} refeições selecionadas.`;
      }
    }

    if (targetStep === 5) {
      const hasAnyFiles = files.length > 0;
      if (hasAnyFiles && !answers.photoPrivacyConsent) {
        errs.photoPrivacyConsent = ui.errors.photoStep;
      } else if (!hasAnyFiles && !answers.skipPhotosForNow) {
        errs.photoPrivacyConsent = ui.errors.photoStep;
      }
    }

    return errs;
  };

  const handleNextStep = () => {
    const errs = validateStep(step);
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setFeedback({ type: "error", text: Object.values(errs)[0] });
      return;
    }
    setFieldErrors({});
    setFeedback(null);
    setStep((s) => Math.min(5, s + 1));
  };

  const handleFileUpload = async (
    category: PatientFileCategory,
    fileList: FileList | null
  ) => {
    if (!fileList || fileList.length === 0) return;
    setUploadingSlot(category);
    setFeedback(null);

    try {
      const incoming = Array.from(fileList);
      const uploadedItems: PatientUploadedFile[] = [];

      for (const file of incoming) {
        const { dataUrl, mimeType } = await fileToOptimizedDataUrl(file);
        let storagePath: string | undefined;

        if (!isDemoMode) {
          const fd = new FormData();
          fd.append("orderId", orderId);
          fd.append("category", category);
          fd.append("file", file);
          const res = await fetch("/api/anamnesis/files", {
            method: "POST",
            body: fd,
          });
          if (res.ok) {
            const payload = (await res.json()) as { storagePath?: string };
            storagePath = payload.storagePath;
          }
        }

        uploadedItems.push({
          id: `${category}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          category,
          fileName: file.name,
          mimeType,
          sizeBytes: file.size,
          dataUrl,
          storagePath,
          uploadedAt: new Date().toISOString(),
        });
      }

      setFiles((prev) => {
        if (category === "lab_exam") {
          return [...prev, ...uploadedItems];
        }
        // Substitui o ângulo único (frente / lateral / costas)
        return [
          ...prev.filter((f) => f.category !== category),
          uploadedItems[0],
        ];
      });

      if (category !== "lab_exam") {
        updateField("skipPhotosForNow", false);
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Não foi possível ler o arquivo selecionado. Tente JPG, PNG, WebP ou PDF.",
      });
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleRemoveFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const handleRunAiPhotoAnalysis = async () => {
    const age = parseNumericField(answers.ageYears);
    const weight = parseNumericField(answers.weightKg);
    const height = parseNumericField(answers.heightCm);

    if (bodyPhotos.length === 0 || !age || !weight || !height) {
      setFeedback({ type: "error", text: ui.errors.analyzeNeedData });
      return;
    }

    setAnalyzingAi(true);
    setFeedback(null);

    const payloadPhotos = bodyPhotos
      .filter((p) => p.dataUrl)
      .map((p) => ({
        category: p.category as "photo_front" | "photo_side" | "photo_back",
        mimeType: (p.mimeType === "image/png" || p.mimeType === "image/webp"
          ? p.mimeType
          : "image/jpeg") as "image/jpeg" | "image/png" | "image/webp",
        base64: (p.dataUrl || "").split(",")[1] || "",
      }));

    // Medição da silhueta no próprio navegador (MediaPipe): precisa de frente + lado.
    let photoMeasurement: AiBodyAnalysisResult["photoMeasurement"] = null;
    const front = bodyPhotos.find((p) => p.category === "photo_front")?.dataUrl;
    const side = bodyPhotos.find((p) => p.category === "photo_side")?.dataUrl;
    if (front && side) {
      try {
        const { measureFromPhotos } = await import("@/lib/photo-silhouette");
        const m = await measureFromPhotos({
          frontDataUrl: front,
          sideDataUrl: side,
          heightCm: height,
        });
        if (m) {
          photoMeasurement = {
            waistCm: m.waistCm,
            hipCm: m.hipCm,
            warnings: m.warnings.slice(0, 8),
          };
        }
      } catch {
        // Sem suporte a WebAssembly ou falha ao baixar o modelo: segue sem a silhueta.
      }
    }

    try {
      const res = await fetch("/api/anamnesis/analyze-photos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          biologicalSex: answers.biologicalSex,
          ageYears: age,
          weightKg: weight,
          heightCm: height,
          waistCm: parseNumericField(answers.waistCm),
          hipCm: parseNumericField(answers.hipCm),
          neckCm: parseNumericField(answers.neckCm),
          photoMeasurement,
          photos: payloadPhotos,
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          ok?: boolean;
          analysis?: AiBodyAnalysisResult;
        };
        if (data.ok && data.analysis) {
          setAiAnalysis(data.analysis);
          setAnalyzingAi(false);
          return;
        }
      }
    } catch {
      // Fallback para export estático (GitHub Pages sem /api)
    }

    // Fallback local (export estático sem /api): mesmas equações do servidor.
    setAiAnalysis(
      buildAnthropometricResult(
        {
          biologicalSex: answers.biologicalSex === "male" ? "male" : "female",
          ageYears: age,
          weightKg: weight,
          heightCm: height,
          waistCm: parseNumericField(answers.waistCm),
          hipCm: parseNumericField(answers.hipCm),
          neckCm: parseNumericField(answers.neckCm),
          photoWaistCm: photoMeasurement?.waistCm ?? null,
          photoHipCm: photoMeasurement?.hipCm ?? null,
        },
        payloadPhotos.map((p) => p.category),
        undefined,
        photoMeasurement
      )
    );
    setAnalyzingAi(false);
  };

  const handleSave = async (action: "draft" | "submit") => {
    setFeedback(null);

    if (action === "submit") {
      // Valida todas as etapas obrigatórias antes de finalizar
      for (const sIdx of [0, 1, 3, 4, 5]) {
        const errs = validateStep(sIdx);
        if (Object.keys(errs).length > 0) {
          setStep(sIdx);
          setFieldErrors(errs);
          setFeedback({ type: "error", text: Object.values(errs)[0] });
          return;
        }
      }
    }

    setBusyAction(action);

    try {
      if (!isDemoMode) {
        const res = await fetch("/api/anamnesis", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId, action, answers, aiAnalysis }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          status?: AnamnesisStatus;
          submittedAt?: string | null;
        };
        if (!res.ok || !data.ok) {
          setFeedback({
            type: "error",
            text: data.error || "Confira os campos obrigatórios.",
          });
          setBusyAction(null);
          return;
        }
        const nextStatus: AnamnesisStatus =
          data.status ?? (action === "submit" ? "submitted" : "draft");
        const nextSubmittedAt =
          data.submittedAt ??
          (action === "submit" ? new Date().toISOString() : null);
        onSaved(answers, nextStatus, nextSubmittedAt, files, aiAnalysis);
        setEditingOverride(false);
        if (action === "draft") {
          setFeedback({ type: "success", text: ui.draftSaved });
        }
      } else {
        const nextStatus: AnamnesisStatus =
          action === "submit" ? "submitted" : "draft";
        const nextSubmittedAt =
          action === "submit" ? new Date().toISOString() : null;
        onSaved(answers, nextStatus, nextSubmittedAt, files, aiAnalysis);
        setEditingOverride(false);
        if (action === "draft") {
          setFeedback({ type: "success", text: ui.draftSaved });
        }
      }
    } catch {
      // Falha de rede no site real: avisa em vez de fingir que salvou.
      if (!isDemoMode) {
        setFeedback({
          type: "error",
          text: "Sem conexão com o servidor. Suas respostas não foram salvas; tente de novo em instantes.",
        });
        return;
      }
      const nextStatus: AnamnesisStatus =
        action === "submit" ? "submitted" : "draft";
      onSaved(
        answers,
        nextStatus,
        action === "submit" ? new Date().toISOString() : null,
        files,
        aiAnalysis
      );
      setEditingOverride(false);
      if (action === "draft") {
        setFeedback({ type: "success", text: ui.draftSaved });
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadPdf = async () => {
    setDownloadingType("pdf");
    try {
      await downloadAnamnesisPdf({
        patientName,
        patientEmail,
        planName,
        orderId,
        answers,
        aiAnalysis,
        files,
        submittedAt,
        locale,
      });
    } finally {
      setDownloadingType(null);
    }
  };

  const handleDownloadZip = async () => {
    setDownloadingType("zip");
    try {
      await downloadPatientDossierZip({
        patientName,
        patientEmail,
        planName,
        orderId,
        answers,
        aiAnalysis,
        files,
        submittedAt,
        locale,
      });
    } finally {
      setDownloadingType(null);
    }
  };

  // =========================================================================
  // VISÃO FINALIZADA — DOSSIÊ CLÍNICO COMPLETO + PASTA DO PACIENTE (.ZIP)
  // =========================================================================
  if (isLockedSubmitted) {
    const whatsappDossierUrl = buildWhatsAppUrl(
      buildCompleteWhatsAppDossierMessage({
        patientName,
        patientEmail,
        planName,
        orderId,
        paymentStatusText,
        report: liveReport,
        photosCount: bodyPhotos.length,
        examsCount: labExams.length,
        scheduledAt: nextScheduledAt,
        meetingUrl: nextMeetingUrl,
      })
    );

    return (
      <div className="space-y-6">
        <div className="rounded-[30px] bg-white p-7 shadow-card sm:p-10">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold tracking-[0.12em] text-wine-900 uppercase hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {ui.backToPortal}
          </button>

          <div className="mt-6 rounded-[26px] border border-emerald-200 bg-emerald-50/70 p-6 sm:p-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-3 py-1 font-sans text-[10px] font-bold tracking-[0.12em] text-white uppercase">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {ui.submittedBadge}
            </span>
            <h2 className="mt-4 font-display text-3xl font-medium text-wine-900">
              {ui.submittedTitle}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-700">
              {hasLiveConsultation
                ? ui.submittedBodyCall
                : ui.submittedBodyAsync}
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={whatsappDossierUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-emerald-700 px-6 py-3 font-sans text-xs font-semibold tracking-[0.1em] text-white uppercase shadow-soft transition-colors hover:bg-emerald-800"
              >
                <MessageCircle className="h-4 w-4" />
                Enviar Resumo no WhatsApp da Dra. Letícia
              </a>

              <button
                type="button"
                onClick={handleDownloadZip}
                disabled={downloadingType !== null}
                className="inline-flex items-center gap-2 rounded-full bg-wine-900 px-6 py-3 font-sans text-xs font-semibold tracking-[0.1em] text-cream-50 uppercase shadow-soft transition-colors hover:bg-wine-800 disabled:opacity-60"
              >
                <FolderArchive className="h-4 w-4" />
                {downloadingType === "zip" ? "..." : ui.downloadZip}
              </button>

              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={downloadingType !== null}
                className="inline-flex items-center gap-2 rounded-full border border-wine-900/25 bg-white px-5 py-3 font-sans text-xs font-semibold tracking-[0.1em] text-wine-900 uppercase transition-colors hover:bg-cream-100 disabled:opacity-60"
              >
                <Download className="h-4 w-4" />
                {downloadingType === "pdf" ? "..." : ui.downloadPdf}
              </button>

              {hasLiveConsultation && onGoToSchedule && (
                <button
                  type="button"
                  onClick={onGoToSchedule}
                  className="inline-flex items-center gap-2 rounded-full bg-cream-200 px-5 py-3 font-sans text-xs font-semibold tracking-[0.1em] text-wine-900 uppercase transition-colors hover:bg-wine-900 hover:text-cream-50"
                >
                  <Calendar className="h-4 w-4" />
                  {ui.goSchedule}
                </button>
              )}

              {isDemoMode && (
                <button
                  type="button"
                  onClick={() => setEditingOverride(true)}
                  className="inline-flex items-center gap-1.5 rounded-full px-4 py-3 font-sans text-xs font-semibold text-ink-500 hover:text-wine-900"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {ui.reopenDemo}
                </button>
              )}
            </div>

            <p className="mt-3 text-[11px] text-emerald-900/80">{ui.zipHint}</p>
          </div>
        </div>

        {/* Painel Completo de Índices Calculados (Estilo DietSystem) */}
        <div className="rounded-[30px] bg-white p-7 shadow-card sm:p-10">
          <p className="font-sans text-[10px] font-bold tracking-[0.16em] text-wine-700 uppercase">
            DietSystem Reference · CRN-7 20308
          </p>
          <h3 className="mt-1 font-display text-3xl font-medium text-wine-900">
            {ui.reportTitle}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-ink-700">
            {ui.reportSubtitle}
          </p>

          {/* 4 KPIs principais */}
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl bg-cream-50 p-4">
              <p className="font-sans text-[10px] font-bold tracking-[0.12em] text-wine-700 uppercase">
                IMC (OMS)
              </p>
              <p className="mt-1 font-display text-3xl font-semibold text-wine-900">
                {liveReport.bmi ?? "—"} <span className="text-sm">kg/m²</span>
              </p>
              <p className="mt-1 text-[11px] text-ink-700">
                {liveReport.bmiClassification}
              </p>
            </div>

            <div className="rounded-2xl bg-cream-50 p-4">
              <p className="font-sans text-[10px] font-bold tracking-[0.12em] text-wine-700 uppercase">
                Idade Metabólica Est.
              </p>
              <p className="mt-1 font-display text-3xl font-semibold text-wine-900">
                {liveReport.metabolicAgeYears ?? "—"}{" "}
                <span className="text-sm">anos</span>
              </p>
              <p className="mt-1 text-[11px] text-ink-700">
                {liveReport.metabolicAgeDeltaYears !== null
                  ? `${liveReport.metabolicAgeDeltaYears > 0 ? "+" : ""}${liveReport.metabolicAgeDeltaYears} anos vs. idade cronológica`
                  : "—"}
              </p>
            </div>

            <div className="rounded-2xl bg-cream-50 p-4">
              <p className="font-sans text-[10px] font-bold tracking-[0.12em] text-wine-700 uppercase">
                % Gordura Corporal
              </p>
              <p className="mt-1 font-display text-3xl font-semibold text-wine-900">
                {liveReport.bodyFatPercent ?? "—"}
                <span className="text-sm">%</span>
              </p>
              <p className="mt-1 text-[11px] text-ink-700">
                {liveReport.bodyFatMethod}
              </p>
            </div>

            <div className="rounded-2xl bg-cream-50 p-4">
              <p className="font-sans text-[10px] font-bold tracking-[0.12em] text-wine-700 uppercase">
                Score de Hábitos
              </p>
              <p className="mt-1 font-display text-3xl font-semibold text-wine-900">
                {liveReport.lifestyleScore}
                <span className="text-sm"> / 100</span>
              </p>
              <p className="mt-1 text-[11px] text-ink-700">
                Sono ~{liveReport.estimatedSleepHours ?? "—"}h · Água{" "}
                {liveReport.currentWaterLiters ?? "—"} L
              </p>
            </div>
          </div>

          {/* Energia, Macros e Antropometria */}
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-cream-200 p-5">
              <p className="font-sans text-[10.5px] font-bold tracking-[0.14em] text-wine-900 uppercase">
                Metabolismo, Calorias e Macronutrientes
              </p>
              <dl className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-600">TMB (Mifflin-St Jeor)</dt>
                  <dd className="font-semibold text-wine-900">
                    {liveReport.bmrMifflinKcal ?? "—"} kcal/dia
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-600">TMB (Harris-Benedict)</dt>
                  <dd className="font-semibold text-ink-900">
                    {liveReport.bmrHarrisBenedictKcal ?? "—"} kcal/dia
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-600">TMB (Katch-McArdle)</dt>
                  <dd className="font-semibold text-ink-900">
                    {liveReport.bmrKatchMcArdleKcal ?? "—"} kcal/dia
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-600">
                    GET / TDEE ({liveReport.activityMultiplier}x)
                  </dt>
                  <dd className="font-semibold text-wine-900">
                    {liveReport.tdeeKcal ?? "—"} kcal/dia
                  </dd>
                </div>
                <div className="flex justify-between gap-2 border-t border-cream-200 pt-2">
                  <dt className="font-semibold text-wine-900">
                    Meta Calórica Sugerida
                  </dt>
                  <dd className="font-bold text-wine-900">
                    {liveReport.suggestedTargetKcal ?? "—"} kcal/dia
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-600">Macros Sugeridos</dt>
                  <dd className="font-semibold text-ink-900">
                    P {liveReport.proteinGrams}g · G {liveReport.fatGrams}g · C{" "}
                    {liveReport.carbsGrams}g
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-600">Hidratação Ideal vs. Atual</dt>
                  <dd className="font-semibold text-ink-900">
                    {liveReport.idealWaterLiters} L vs.{" "}
                    {liveReport.currentWaterLiters ?? "—"} L
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-2xl border border-cream-200 p-5">
              <p className="font-sans text-[10.5px] font-bold tracking-[0.14em] text-wine-900 uppercase">
                Composição Corporal & Risco Cardiometabólico (OMS)
              </p>
              <dl className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-600">US Navy (Circunferências)</dt>
                  <dd className="font-semibold text-wine-900">
                    {liveReport.bodyFatUsNavyPercent !== null
                      ? `${liveReport.bodyFatUsNavyPercent}%`
                      : "Informe pescoço, cintura" +
                        (answers.biologicalSex === "female" ? " e quadril" : "")}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-600">Deurenberg (IMC + Idade)</dt>
                  <dd className="font-semibold text-ink-900">
                    {liveReport.bodyFatDeurenbergPercent !== null
                      ? `${liveReport.bodyFatDeurenbergPercent}%`
                      : "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-600">Massa Magra / Massa Gorda</dt>
                  <dd className="font-semibold text-wine-900">
                    {liveReport.leanMassKg ?? "—"} kg /{" "}
                    {liveReport.fatMassKg ?? "—"} kg
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-600">Faixa de Peso Saudável</dt>
                  <dd className="font-semibold text-ink-900">
                    {liveReport.healthyWeightMinKg} –{" "}
                    {liveReport.healthyWeightMaxKg} kg
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-600">Peso Ideal (Devine)</dt>
                  <dd className="font-semibold text-ink-900">
                    {liveReport.idealWeightDevineKg ?? "—"} kg
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-600">RCQ (Cintura / Quadril)</dt>
                  <dd className="font-semibold text-ink-900">
                    {liveReport.waistHipRatio ?? "—"} ·{" "}
                    {liveReport.waistHipRisk.split("(")[0].trim()}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-600">RCE (Cintura / Estatura)</dt>
                  <dd className="font-semibold text-ink-900">
                    {liveReport.waistHeightRatio ?? "—"} ·{" "}
                    {liveReport.waistHeightRisk.split("(")[0].trim()}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-600">Arquivos na Pasta</dt>
                  <dd className="font-semibold text-wine-900">
                    {bodyPhotos.length} foto(s) · {labExams.length} exame(s)
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {liveReport.clinicalFlags.length > 0 && (
            <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
              <p className="font-sans text-[10px] font-bold tracking-[0.14em] text-amber-900 uppercase">
                Pontos de Atenção Clínica para a Consulta
              </p>
              <ul className="mt-2 space-y-1 text-xs text-amber-950">
                {liveReport.clinicalFlags.map((flag) => (
                  <li key={flag}>• {flag}</li>
                ))}
              </ul>
            </div>
          )}

          {aiAnalysis && (
            <div className="mt-5 rounded-2xl border border-wine-900/15 bg-cream-50/80 p-5">
              <p className="inline-flex items-center gap-1.5 font-sans text-[10px] font-bold tracking-[0.14em] text-wine-900 uppercase">
                <Sparkles className="h-3.5 w-3.5" />
                Análise Visual Assistida por IA ({aiAnalysis.photosAnalyzedCount}{" "}
                foto(s) · Confiança {aiAnalysis.confidenceLevel})
              </p>
              <p className="mt-2 text-xs font-semibold text-wine-900">
                Faixa % Gordura estimada: {aiAnalysis.estimatedBodyFatMin}% –{" "}
                {aiAnalysis.estimatedBodyFatMax}% ·{" "}
                {aiAnalysis.fatDistributionPattern}
              </p>
              <p className="mt-1 text-xs text-ink-700">
                {aiAnalysis.postureAndSymmetryNotes}
              </p>
              <ul className="mt-2 space-y-1 text-xs text-ink-700">
                {aiAnalysis.clinicalObservations.map((obs) => (
                  <li key={obs}>• {obs}</li>
                ))}
              </ul>
              <p className="mt-2 text-[10.5px] italic text-ink-500">
                {aiAnalysis.disclaimer}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // WIZARD INTERATIVO DE 6 ETAPAS
  // =========================================================================
  return (
    <div className="rounded-[30px] bg-white p-6 shadow-card sm:p-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold tracking-[0.12em] text-wine-900 uppercase hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {ui.backToPortal}
        </button>

        <button
          type="button"
          onClick={() => handleSave("draft")}
          disabled={busyAction !== null}
          className="inline-flex items-center gap-1.5 rounded-full border border-wine-900/20 bg-cream-50 px-4 py-1.5 font-sans text-[11px] font-semibold text-wine-900 uppercase transition-colors hover:bg-cream-200 disabled:opacity-60"
        >
          <Save className="h-3.5 w-3.5" />
          {busyAction === "draft" ? ui.saving : ui.saveDraft}
        </button>
      </div>

      <div className="mt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-sans text-[10.5px] font-bold tracking-[0.16em] text-wine-700 uppercase">
            {ui.stepOf(step + 1, 6)} · {planName}
          </p>
          <span className="font-sans text-[10px] font-semibold text-wine-700">
            {ui.requiredHint}
          </span>
        </div>
        <h2 className="mt-1 font-display text-3xl font-medium text-wine-900 sm:text-4xl">
          {ui.title}
        </h2>
        <p className="mt-1.5 max-w-3xl text-xs leading-relaxed text-ink-700 sm:text-sm">
          {ui.subtitle}
        </p>
      </div>

      {/* Barra de Progresso + 6 Etapas */}
      <div className="mt-6">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-cream-200">
          <div
            className="h-full rounded-full bg-wine-900 transition duration-300"
            style={{ width: `${((step + 1) / 6) * 100}%` }}
          />
        </div>
        <div className="mt-3 grid grid-cols-6 gap-1 sm:gap-2">
          {ui.stepNames.map((name, idx) => {
            const Icon = STEP_ICONS[idx];
            const active = idx === step;
            const passed = idx < step;
            return (
              <button
                key={name}
                type="button"
                onClick={() => {
                  if (idx <= step) {
                    setStep(idx);
                  } else {
                    handleNextStep();
                  }
                }}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 rounded-2xl border px-1.5 py-2.5 text-center transition lg:flex-row lg:gap-1.5",
                  active
                    ? "border-wine-900 bg-wine-900 text-cream-50 shadow-xs"
                    : passed
                      ? "border-wine-900/20 bg-cream-100 text-wine-900"
                      : "border-cream-200 bg-cream-50/50 text-ink-500 hover:border-wine-900/30"
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden font-sans text-[9.5px] font-semibold leading-tight uppercase lg:inline">
                  {name}
                </span>
                <span className="font-sans text-[10px] font-semibold lg:hidden">
                  {idx + 1}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Feedback */}
      {feedback && (
        <div
          className={cn(
            "mt-5 flex items-start gap-2 rounded-2xl px-4 py-3 text-xs font-medium",
            feedback.type === "success"
              ? "border border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border border-red-200 bg-red-50 text-red-900"
          )}
        >
          {feedback.type === "error" && (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* ================================================================= */}
      {/* ETAPA 1 — Perfil Biológico, Objetivo e Antropometria              */}
      {/* ================================================================= */}
      {step === 0 && (
        <div className="mt-6 space-y-5">
          {/* Sexo Biológico + Idade + Peso + Altura (Obrigatórios para cálculos) */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Sexo biológico (cálculos TMB/OMS) *
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {ui.sexLabels.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => updateField("biologicalSex", s.value)}
                    className={cn(
                      "rounded-2xl border py-2.5 text-xs font-semibold transition",
                      answers.biologicalSex === s.value
                        ? "border-wine-900 bg-wine-900 text-cream-50"
                        : "border-cream-300 bg-cream-50/50 text-ink-800"
                    )}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Idade (anos) *
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={answers.ageYears}
                onChange={(e) => updateField("ageYears", e.target.value)}
                placeholder="29"
                className={cn(
                  "mt-1.5 w-full rounded-2xl border bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:bg-white focus:outline-none",
                  fieldErrors.ageYears
                    ? "border-red-500"
                    : "border-cream-300 focus:border-wine-900"
                )}
              />
              {fieldErrors.ageYears && (
                <p className="mt-1 text-[11px] text-red-700">
                  {fieldErrors.ageYears}
                </p>
              )}
            </div>

            <div>
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Peso atual (kg) *
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={answers.weightKg}
                onChange={(e) => updateField("weightKg", e.target.value)}
                placeholder="65.5"
                className={cn(
                  "mt-1.5 w-full rounded-2xl border bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:bg-white focus:outline-none",
                  fieldErrors.weightKg
                    ? "border-red-500"
                    : "border-cream-300 focus:border-wine-900"
                )}
              />
              {fieldErrors.weightKg && (
                <p className="mt-1 text-[11px] text-red-700">
                  {fieldErrors.weightKg}
                </p>
              )}
            </div>

            <div>
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Altura (cm) *
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={answers.heightCm}
                onChange={(e) => updateField("heightCm", e.target.value)}
                placeholder="165"
                className={cn(
                  "mt-1.5 w-full rounded-2xl border bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:bg-white focus:outline-none",
                  fieldErrors.heightCm
                    ? "border-red-500"
                    : "border-cream-300 focus:border-wine-900"
                )}
              />
              {fieldErrors.heightCm && (
                <p className="mt-1 text-[11px] text-red-700">
                  {fieldErrors.heightCm}
                </p>
              )}
            </div>
          </div>

          {/* Circunferências com Guia Oficial de Medição (US Navy + RCQ + RCE) */}
          <div className="rounded-2xl border border-cream-200 bg-cream-50/60 p-4">
            <p className="font-sans text-[10.5px] font-bold tracking-[0.14em] text-wine-900 uppercase">
              Circunferências Corporais (Fórmula US Navy, RCQ e RCE — informe em cm)
            </p>
            <div className="mt-2 rounded-xl border border-wine-900/10 bg-white/90 p-3 text-[11px] leading-relaxed text-ink-700">
              <p className="font-semibold text-wine-900">
                Como medir corretamente com fita métrica:
              </p>
              <ul className="mt-1 space-y-0.5">
                <li>
                  • <strong>Pescoço:</strong> logo abaixo do pomo de adão (gogó),
                  com os ombros relaxados e olhando para frente.
                </li>
                <li>
                  • <strong>Cintura:</strong>{" "}
                  {answers.biologicalSex === "female"
                    ? "na parte mais estreita da cintura (um pouco acima do umbigo), sem puxar a barriga."
                    : "na altura do umbigo (ou no maior perímetro abdominal), soltando o ar sem puxar a barriga."}
                </li>
                {answers.biologicalSex === "female" && (
                  <li>
                    • <strong>Quadril:</strong> na parte mais larga das nádegas,
                    com os pés juntos e a fita bem nivelada.
                  </li>
                )}
              </ul>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <div>
                <label className="block font-sans text-[11px] font-semibold text-ink-700">
                  Cintura (cm)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={answers.waistCm}
                  onChange={(e) => updateField("waistCm", e.target.value)}
                  placeholder="76"
                  className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3 py-2 text-sm text-ink-900 focus:border-wine-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-sans text-[11px] font-semibold text-ink-700">
                  Quadril (cm)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={answers.hipCm}
                  onChange={(e) => updateField("hipCm", e.target.value)}
                  placeholder="98"
                  className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3 py-2 text-sm text-ink-900 focus:border-wine-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-sans text-[11px] font-semibold text-ink-700">
                  Pescoço (cm)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={answers.neckCm}
                  onChange={(e) => updateField("neckCm", e.target.value)}
                  placeholder="33"
                  className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3 py-2 text-sm text-ink-900 focus:border-wine-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-sans text-[11px] font-semibold text-ink-700">
                  Braço (cm)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={answers.armCm}
                  onChange={(e) => updateField("armCm", e.target.value)}
                  placeholder="29"
                  className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3 py-2 text-sm text-ink-900 focus:border-wine-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-sans text-[11px] font-semibold text-ink-700">
                  Coxa (cm)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={answers.thighCm}
                  onChange={(e) => updateField("thighCm", e.target.value)}
                  placeholder="55"
                  className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3 py-2 text-sm text-ink-900 focus:border-wine-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-sans text-[11px] font-semibold text-ink-700">
                  Peso meta (kg)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={answers.targetWeightKg}
                  onChange={(e) => updateField("targetWeightKg", e.target.value)}
                  placeholder="60"
                  className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3 py-2 text-sm text-ink-900 focus:border-wine-900 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Prévia instantânea dos cálculos clínicos */}
          {liveReport.hasCoreMetrics && (
            <div className="grid gap-2.5 rounded-2xl bg-wine-900/5 p-4 sm:grid-cols-4">
              <div>
                <p className="font-sans text-[9.5px] font-bold text-wine-700 uppercase">
                  IMC Estimado
                </p>
                <p className="font-display text-xl font-semibold text-wine-900">
                  {liveReport.bmi} kg/m²
                </p>
              </div>
              <div>
                <p className="font-sans text-[9.5px] font-bold text-wine-700 uppercase">
                  TMB (Mifflin)
                </p>
                <p className="font-display text-xl font-semibold text-wine-900">
                  {liveReport.bmrMifflinKcal} kcal
                </p>
              </div>
              <div>
                <p className="font-sans text-[9.5px] font-bold text-wine-700 uppercase">
                  % Gordura Est.
                </p>
                <p className="font-display text-xl font-semibold text-wine-900">
                  {liveReport.bodyFatPercent ?? "—"}%
                </p>
              </div>
              <div>
                <p className="font-sans text-[9.5px] font-bold text-wine-700 uppercase">
                  Água Ideal
                </p>
                <p className="font-display text-xl font-semibold text-wine-900">
                  {liveReport.idealWaterLiters} L/dia
                </p>
              </div>
            </div>
          )}

          <div>
            <label className="block font-sans text-xs font-semibold text-wine-900">
              Qual é o seu objetivo principal? *
            </label>
            <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {ui.goals.map((g) => (
                <button
                  key={g.value}
                  type="button"
                  onClick={() => updateField("primaryGoal", g.value)}
                  className={cn(
                    "flex items-center justify-between rounded-2xl border px-4 py-3 text-left text-xs font-medium transition",
                    answers.primaryGoal === g.value
                      ? "border-wine-900 bg-wine-900 text-cream-50"
                      : "border-cream-300 bg-cream-50/50 text-ink-800 hover:border-wine-900/40"
                  )}
                >
                  <span>{g.label}</span>
                  {answers.primaryGoal === g.value && (
                    <Check className="h-3.5 w-3.5 shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-sans text-xs font-semibold text-wine-900">
              Histórico de dietas anteriores
            </label>
            <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {(
                [
                  ["nunca_fez", "Nunca fiz dieta antes"],
                  ["efeito_sanfona", "Já fiz várias (efeito sanfona)"],
                  ["ja_teve_nutri", "Já tive acompanhamento com nutri"],
                  ["conta_propria", "Tento seguir dieta por conta própria"],
                ] as Array<[DietHistory, string]>
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => updateField("dietHistory", val)}
                  className={cn(
                    "rounded-2xl border px-3.5 py-2.5 text-left text-xs font-medium transition",
                    answers.dietHistory === val
                      ? "border-wine-900 bg-wine-900 text-cream-50"
                      : "border-cream-300 bg-cream-50/50 text-ink-800 hover:border-wine-900/40"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-sans text-xs font-semibold text-wine-900">
              Conte o que deseja conquistar nos próximos meses *
            </label>
            <textarea
              rows={3}
              value={answers.goalDetails}
              onChange={(e) => updateField("goalDetails", e.target.value)}
              placeholder="Ex.: Quero reduzir 6 kg sem cortar minha vida social, melhorar minha disposição à tarde e manter a massa muscular."
              className={cn(
                "mt-1.5 w-full rounded-2xl border bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:bg-white focus:outline-none",
                fieldErrors.goalDetails
                  ? "border-red-500"
                  : "border-cream-300 focus:border-wine-900"
              )}
            />
            {fieldErrors.goalDetails && (
              <p className="mt-1 text-[11px] text-red-700">
                {fieldErrors.goalDetails}
              </p>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* ETAPA 2 — Rotina Diária, Sono e Hidratação                        */}
      {/* ================================================================= */}
      {step === 1 && (
        <div className="mt-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Qual sua profissão?
              </label>
              <input
                type="text"
                value={answers.profession ?? ""}
                onChange={(e) => updateField("profession", e.target.value)}
                placeholder="Ex.: professora, enfermeira, estudante"
                maxLength={120}
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Estado civil
              </label>
              <select
                value={answers.maritalStatus ?? ""}
                onChange={(e) => updateField("maritalStatus", e.target.value)}
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              >
                <option value="">Prefiro não informar</option>
                <option value="Solteira(o)">Solteira(o)</option>
                <option value="Casada(o) / união estável">Casada(o) / união estável</option>
                <option value="Divorciada(o) / separada(o)">Divorciada(o) / separada(o)</option>
                <option value="Viúva(o)">Viúva(o)</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Horário que acorda *
              </label>
              <input
                type="time"
                value={answers.wakeUpTime}
                onChange={(e) => updateField("wakeUpTime", e.target.value)}
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Horário que dorme *
              </label>
              <input
                type="time"
                value={answers.sleepTime}
                onChange={(e) => updateField("sleepTime", e.target.value)}
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Água por dia (litros) *
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={answers.waterLiters}
                onChange={(e) => updateField("waterLiters", e.target.value)}
                placeholder="2.0"
                className={cn(
                  "mt-1.5 w-full rounded-2xl border bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:bg-white focus:outline-none",
                  fieldErrors.waterLiters
                    ? "border-red-500"
                    : "border-cream-300 focus:border-wine-900"
                )}
              />
              {fieldErrors.waterLiters && (
                <p className="mt-1 text-[11px] text-red-700">
                  {fieldErrors.waterLiters}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block font-sans text-xs font-semibold text-wine-900">
              Qualidade do sono *
            </label>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {ui.sleepQualities.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateField("sleepQuality", opt.value)}
                  className={cn(
                    "rounded-2xl border px-4 py-3 text-left text-xs font-medium transition",
                    answers.sleepQuality === opt.value
                      ? "border-wine-900 bg-wine-900 text-cream-50"
                      : "border-cream-300 bg-cream-50/50 text-ink-800 hover:border-wine-900/40"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="max-w-xs">
            <label className="block font-sans text-xs font-semibold text-wine-900">
              Quantas horas de sono por noite?
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={answers.sleepHours ?? ""}
              onChange={(e) => updateField("sleepHours", e.target.value)}
              placeholder="Ex.: 7"
              maxLength={10}
              className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Rotina de trabalho / estudos *
              </label>
              <select
                value={answers.workRoutine}
                onChange={(e) =>
                  updateField("workRoutine", e.target.value as WorkRoutine)
                }
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              >
                {ui.workRoutines.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Nível de estresse atual *
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {ui.stressLevels.map((lvl) => (
                  <button
                    key={lvl.value}
                    type="button"
                    onClick={() => updateField("stressLevel", lvl.value)}
                    className={cn(
                      "rounded-2xl border py-3 text-xs font-semibold transition",
                      answers.stressLevel === lvl.value
                        ? "border-wine-900 bg-wine-900 text-cream-50"
                        : "border-cream-300 bg-cream-50/50 text-ink-800"
                    )}
                  >
                    {lvl.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block font-sans text-xs font-semibold text-wine-900">
              Descreva sua rotina de trabalho
            </label>
            <textarea
              rows={3}
              value={answers.workRoutineDetails ?? ""}
              onChange={(e) => updateField("workRoutineDetails", e.target.value)}
              placeholder="Ex.: trabalho das 8h às 17h sentada, almoço fora, 2 plantões noturnos por semana"
              maxLength={1200}
              className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
            />
          </div>

          {/* Álcool, Cafeína e Tabagismo */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Consumo de álcool
              </label>
              <select
                value={answers.alcoholIntake}
                onChange={(e) =>
                  updateField("alcoholIntake", e.target.value as AlcoholIntake)
                }
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              >
                <option value="nao_consome">Não consumo álcool</option>
                <option value="social_raro">Socialmente / raramente</option>
                <option value="finais_semana">Nos finais de semana</option>
                <option value="frequente">Frequente (3x ou mais/semana)</option>
              </select>
            </div>

            <div>
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Consumo de café / cafeína
              </label>
              <select
                value={answers.caffeineIntake}
                onChange={(e) =>
                  updateField("caffeineIntake", e.target.value as CaffeineIntake)
                }
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              >
                <option value="nao_toma">Não tomo café / cafeína</option>
                <option value="1_2_xicaras">1 a 2 xícaras por dia</option>
                <option value="3_4_xicaras">3 a 4 xícaras por dia</option>
                <option value="5_ou_mais">5 ou mais xícaras / energéticos</option>
              </select>
            </div>

            <div>
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Tabagismo / Vape
              </label>
              <select
                value={answers.smokingStatus}
                onChange={(e) =>
                  updateField("smokingStatus", e.target.value as SmokingStatus)
                }
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              >
                <option value="nao">Não fumo</option>
                <option value="ex_fumante">Ex-fumante</option>
                <option value="sim">Sim (cigarro ou vape)</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* ETAPA 3 — Treinos e Fator de Atividade (GET / TDEE)               */}
      {/* ================================================================= */}
      {step === 2 && (
        <div className="mt-6 space-y-5">
          <div>
            <label className="block font-sans text-xs font-semibold text-wine-900">
              Nível de atividade física geral (define o cálculo do GET / TDEE) *
            </label>
            <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {activityOpts.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateField("activityFactor", opt.value)}
                  className={cn(
                    "rounded-2xl border p-3.5 text-left transition",
                    answers.activityFactor === opt.value
                      ? "border-wine-900 bg-wine-900 text-cream-50"
                      : "border-cream-300 bg-cream-50/50 text-ink-800 hover:border-wine-900/40"
                  )}
                >
                  <span className="block text-xs font-bold">{opt.label}</span>
                  <span className="mt-0.5 block text-[11px] opacity-85">
                    {opt.desc}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-sans text-xs font-semibold text-wine-900">
              Prática de exercícios atual *
            </label>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {ui.trainStatuses.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateField("trainsRegularly", opt.value)}
                  className={cn(
                    "rounded-2xl border px-4 py-3 text-xs font-medium transition",
                    answers.trainsRegularly === opt.value
                      ? "border-wine-900 bg-wine-900 text-cream-50"
                      : "border-cream-300 bg-cream-50/50 text-ink-800"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Frequência semanal
              </label>
              <select
                value={answers.workoutFrequency}
                onChange={(e) =>
                  updateField(
                    "workoutFrequency",
                    e.target.value as WorkoutFrequency
                  )
                }
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              >
                {(["0", "1-2", "3-4", "5-6", "7"] as const).map((f) => (
                  <option key={f} value={f}>
                    {f}x / semana
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Intensidade do treino
              </label>
              <select
                value={answers.workoutIntensity}
                onChange={(e) =>
                  updateField(
                    "workoutIntensity",
                    e.target.value as WorkoutIntensity
                  )
                }
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              >
                <option value="nao_treina">Não treino</option>
                <option value="leve">Leve (caminhada / mobilidade)</option>
                <option value="moderado">Moderada (suor leve/constante)</option>
                <option value="intenso">Intensa (musculação / corrida forte)</option>
                <option value="muito_intenso">Muito intensa / Competitiva</option>
              </select>
            </div>

            <div>
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Horário habitual do treino
              </label>
              <select
                value={answers.workoutTimeOfDay}
                onChange={(e) =>
                  updateField(
                    "workoutTimeOfDay",
                    e.target.value as WorkoutTimeOfDay
                  )
                }
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              >
                {ui.workoutTimes.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Duração média (minutos)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={answers.workoutDurationMin}
                onChange={(e) =>
                  updateField("workoutDurationMin", e.target.value)
                }
                placeholder="60"
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-sans text-xs font-semibold text-wine-900">
              Modalidades praticadas
            </label>
            <input
              type="text"
              value={answers.workoutTypes}
              onChange={(e) => updateField("workoutTypes", e.target.value)}
              placeholder="Ex.: Musculação, corrida 5km, pilates, beach tennis..."
              className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* ETAPA 4 — Histórico Clínico, Intestino e Exames                   */}
      {/* ================================================================= */}
      {step === 3 && (
        <div className="mt-6 space-y-5">
          <div>
            <label className="block font-sans text-xs font-semibold text-wine-900">
              Condições diagnosticadas (marque se aplicável)
            </label>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {[...conditions, "Outros"].map((cond) => {
                const selected = answers.diagnosedConditions.includes(cond);
                return (
                  <button
                    key={cond}
                    type="button"
                    onClick={() => toggleCondition(cond)}
                    className={cn(
                      "rounded-full border px-3.5 py-1.5 text-xs font-medium transition",
                      selected
                        ? "border-wine-900 bg-wine-900 text-cream-50"
                        : "border-cream-300 bg-cream-50 text-ink-800 hover:border-wine-900/40"
                    )}
                  >
                    {selected ? "✓ " : "+ "}
                    {cond}
                  </button>
                );
              })}
            </div>
            {answers.diagnosedConditions.includes("Outros") && (
              <div className="mt-3">
                <label className="block font-sans text-[11px] font-semibold text-wine-900">
                  Especifique qual outra condição diagnosticada:
                </label>
                <input
                  type="text"
                  value={answers.otherConditions}
                  onChange={(e) =>
                    updateField("otherConditions", e.target.value)
                  }
                  placeholder="Descreva sua condição ou diagnóstico..."
                  className="mt-1 w-full rounded-2xl border border-wine-900/30 bg-white px-4 py-2.5 text-sm text-ink-900 focus:border-wine-900 focus:outline-none"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block font-sans text-xs font-semibold text-wine-900">
              Sintomas frequentes no dia a dia (marque os que você sente com frequência)
            </label>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {[...symptoms, "Outros"].map((sym) => {
                const selected = (answers.frequentSymptoms ?? []).includes(sym);
                return (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => toggleSymptom(sym)}
                    className={cn(
                      "rounded-full border px-3.5 py-1.5 text-xs font-medium transition",
                      selected
                        ? "border-wine-900 bg-wine-900 text-cream-50"
                        : "border-cream-300 bg-cream-50 text-ink-800 hover:border-wine-900/40"
                    )}
                  >
                    {selected ? "✓ " : "+ "}
                    {sym}
                  </button>
                );
              })}
            </div>
            {(answers.frequentSymptoms ?? []).includes("Outros") && (
              <div className="mt-3">
                <label className="block font-sans text-[11px] font-semibold text-wine-900">
                  Especifique qual outro sintoma você sente com frequência:
                </label>
                <input
                  type="text"
                  value={answers.otherSymptoms ?? ""}
                  onChange={(e) => updateField("otherSymptoms", e.target.value)}
                  placeholder="Descreva outro sintoma frequente no seu dia a dia..."
                  className="mt-1 w-full rounded-2xl border border-wine-900/30 bg-white px-4 py-2.5 text-sm text-ink-900 focus:border-wine-900 focus:outline-none"
                />
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Funcionamento intestinal *
              </label>
              <select
                value={answers.bowelHabit}
                onChange={(e) =>
                  updateField("bowelHabit", e.target.value as BowelHabit)
                }
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              >
                {ui.bowelHabits.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Possui exames de sangue recentes? *
              </label>
              <select
                value={answers.recentExams}
                onChange={(e) =>
                  updateField("recentExams", e.target.value as RecentExams)
                }
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              >
                {ui.recentExamsOpts.map((eOpt) => (
                  <option key={eOpt.value} value={eOpt.value}>
                    {eOpt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Alergias ou intolerâncias alimentares *
              </label>
              <button
                type="button"
                onClick={() => updateField("allergiesIntolerances", "Nenhuma")}
                className="font-sans text-[10.5px] font-semibold text-wine-700 underline hover:text-wine-900"
              >
                {ui.noneQuickBtn}
              </button>
            </div>
            <input
              type="text"
              value={answers.allergiesIntolerances}
              onChange={(e) =>
                updateField("allergiesIntolerances", e.target.value)
              }
              placeholder="Ex.: Intolerância à lactose, alergia a camarão, ou 'Nenhuma'."
              className={cn(
                "mt-1.5 w-full rounded-2xl border bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:bg-white focus:outline-none",
                fieldErrors.allergiesIntolerances
                  ? "border-red-500"
                  : "border-cream-300 focus:border-wine-900"
              )}
            />
            {fieldErrors.allergiesIntolerances && (
              <p className="mt-1 text-[11px] text-red-700">
                {fieldErrors.allergiesIntolerances}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Medicamentos contínuos e suplementos
              </label>
              <textarea
                rows={2}
                value={answers.medicationsAndSupplements}
                onChange={(e) =>
                  updateField("medicationsAndSupplements", e.target.value)
                }
                placeholder="Ex.: Levotiroxina 50mcg, Creatina 5g, Whey, Vitamina D..."
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Outras condições / histórico familiar
              </label>
              <textarea
                rows={2}
                value={answers.otherConditions}
                onChange={(e) => updateField("otherConditions", e.target.value)}
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-sans text-xs font-semibold text-wine-900">
              Saúde da mulher (opcional — ciclo, TPM, gestação/lactação, menopausa)
            </label>
            <input
              type="text"
              value={answers.womensHealthNotes}
              onChange={(e) => updateField("womensHealthNotes", e.target.value)}
              placeholder="Ex.: Ciclo regular de 28 dias, vontade de doce forte na TPM..."
              className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* ETAPA 5 — Rotina Alimentar, Preparo de Refeições e Preferências   */}
      {/* ================================================================= */}
      {step === 4 && (
        <div className="mt-6 space-y-5">
          {/* Refeições por dia (6 opções) */}
          <div>
            <label className="block font-sans text-xs font-semibold text-wine-900">
              Quantas refeições consegue fazer por dia na prática? *
            </label>
            <div className="mt-1.5 grid grid-cols-3 gap-2 sm:grid-cols-6">
              {(
                [
                  ["2", "2x / dia"],
                  ["3", "3x / dia"],
                  ["4", "4x / dia"],
                  ["5", "5x / dia"],
                  ["6", "6x / dia"],
                  ["variavel", "Varia muito"],
                ] as Array<[MealsPerDay, string]>
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleMealsPerDayChange(m)}
                  className={cn(
                    "rounded-2xl border py-2.5 text-xs font-semibold transition",
                    answers.mealsPerDay === m
                      ? "border-wine-900 bg-wine-900 text-cream-50"
                      : "border-cream-300 bg-cream-50/50 text-ink-800 hover:border-wine-900/40"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Preparo das refeições — 8 opções detalhadas em cards selecionáveis */}
          <div>
            <label className="block font-sans text-xs font-semibold text-wine-900">
              Como funciona o preparo das suas refeições no dia a dia? *
            </label>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {ui.cookingOpts.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() =>
                    updateField(
                      "cookingAvailability",
                      c.value as CookingAvailability
                    )
                  }
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-left text-xs font-medium leading-snug transition",
                    answers.cookingAvailability === c.value
                      ? "border-wine-900 bg-wine-900 text-cream-50"
                      : "border-cream-300 bg-cream-50/50 text-ink-800 hover:border-wine-900/40"
                  )}
                >
                  <span>{c.label}</span>
                  {answers.cookingAvailability === c.value && (
                    <Check className="h-3.5 w-3.5 shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Padrão alimentar, Orçamento/Praticidade e Horário de maior fome */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Padrão / preferência alimentar
              </label>
              <select
                value={answers.dietaryPattern}
                onChange={(e) =>
                  updateField("dietaryPattern", e.target.value as DietaryPattern)
                }
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              >
                <option value="como_de_tudo">Como de tudo</option>
                <option value="sem_carne_vermelha">Não como carne vermelha</option>
                <option value="pescetariano">Como peixes, ovos e laticínios (sem carnes)</option>
                <option value="vegetariano">Vegetariano</option>
                <option value="vegano">Vegano (sem produtos de origem animal)</option>
                <option value="sem_lactose">Sem lactose</option>
                <option value="sem_gluten">Sem glúten</option>
              </select>
            </div>

            <div>
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Estilo de orçamento e praticidade
              </label>
              <select
                value={answers.budgetStyle}
                onChange={(e) =>
                  updateField("budgetStyle", e.target.value as BudgetStyle)
                }
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              >
                <option value="economico_basico">Econômico e simples (básico do mercado)</option>
                <option value="equilibrado">Equilibrado (prático + boas variações)</option>
                <option value="ultra_pratico">Ultra prático (preparo em até 10 min)</option>
                <option value="flexivel_gourmet">Flexível (gosto de receitas elaboradas)</option>
              </select>
            </div>

            <div>
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Horário de maior fome / beliscos
              </label>
              <select
                value={answers.peakHungerTime}
                onChange={(e) =>
                  updateField("peakHungerTime", e.target.value as PeakHungerTime)
                }
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              >
                <option value="manha">Manhã</option>
                <option value="tarde">Tarde (pós-almoço / fim de tarde)</option>
                <option value="noite">Noite (ao chegar em casa / pós-jantar)</option>
                <option value="madrugada">Madrugada</option>
                <option value="nao_sente">Não sinto picos fortes de fome</option>
              </select>
            </div>
          </div>

          {/* Recordatório dinâmico com 1 campo por refeição escolhida acima */}
          <div className="rounded-[24px] border border-wine-900/15 bg-cream-50/50 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <label className="block font-sans text-xs font-semibold text-wine-900">
                  Recordatório de um dia alimentar típico (
                  {(answers.mealRecallEntries ?? []).length} refeições) *
                </label>
                <p className="mt-0.5 text-[11px] text-ink-600">
                  Os campos abaixo acompanham automaticamente a quantidade de
                  refeições que você selecionou acima.
                </p>
              </div>
              {answers.mealsPerDay === "variavel" && (
                <button
                  type="button"
                  onClick={handleAddVariableMeal}
                  className="inline-flex items-center gap-1 rounded-full bg-wine-900 px-3.5 py-1.5 font-sans text-[10px] font-semibold text-cream-50 uppercase hover:bg-wine-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Adicionar refeição
                </button>
              )}
            </div>

            <div className="mt-4 space-y-3">
              {(answers.mealRecallEntries ?? []).map((entry, idx) => (
                <div
                  key={`${idx}-${entry.label}`}
                  className="rounded-2xl border border-cream-300 bg-white p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-sans text-[11px] font-bold text-wine-900 uppercase">
                      Refeição {idx + 1} · {entry.label} *
                    </span>
                    <div className="flex items-center gap-2">
                      <label className="font-sans text-[10px] font-semibold text-ink-500">
                        Horário:
                      </label>
                      <input
                        type="time"
                        value={entry.time}
                        onChange={(e) =>
                          handleMealEntryChange(idx, "time", e.target.value)
                        }
                        className="rounded-xl border border-cream-300 bg-cream-50/50 px-2.5 py-1 text-xs text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
                      />
                      {answers.mealsPerDay === "variavel" &&
                        (answers.mealRecallEntries ?? []).length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveVariableMeal(idx)}
                            className="rounded-lg p-1 text-red-600 hover:bg-red-50"
                            aria-label="Remover refeição"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                    </div>
                  </div>
                  <input
                    type="text"
                    value={entry.description}
                    onChange={(e) =>
                      handleMealEntryChange(idx, "description", e.target.value)
                    }
                    placeholder="Ex.: Café com leite, 2 ovos mexidos, 1 pão francês e 1 banana..."
                    className={cn(
                      "mt-2.5 w-full rounded-xl border bg-cream-50/50 px-3.5 py-2.5 text-sm text-ink-900 focus:bg-white focus:outline-none",
                      fieldErrors.currentEatingRecall &&
                        entry.description.trim().length < 3
                        ? "border-red-500"
                        : "border-cream-300 focus:border-wine-900"
                    )}
                  />
                </div>
              ))}
            </div>

            {fieldErrors.currentEatingRecall && (
              <p className="mt-2 text-[11px] font-medium text-red-700">
                {fieldErrors.currentEatingRecall}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Alimentos que você AMA e faz questão de manter
              </label>
              <textarea
                rows={2}
                value={answers.favoriteFoods}
                onChange={(e) => updateField("favoriteFoods", e.target.value)}
                placeholder="Ex.: Café com leite, pão francês, chocolate 70%, frutas..."
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Alimentos que você NÃO gosta / evita
              </label>
              <textarea
                rows={2}
                value={answers.dislikedFoods}
                onChange={(e) => updateField("dislikedFoods", e.target.value)}
                placeholder="Ex.: Fígado, jiló, peixe cozido..."
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Maiores dificuldades (finais de semana, doces, beliscos)
              </label>
              <input
                type="text"
                value={answers.weekendChallenges}
                onChange={(e) =>
                  updateField("weekendChallenges", e.target.value)
                }
                placeholder="Ex.: Chego cansada à noite e belisco antes do jantar..."
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-sans text-xs font-semibold text-wine-900">
                Observações finais para a Dra. Letícia
              </label>
              <input
                type="text"
                value={answers.additionalNotes}
                onChange={(e) => updateField("additionalNotes", e.target.value)}
                placeholder="Viagens frequentes, orçamento de mercado, dúvidas..."
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* ETAPA 6 — Fotos Corporais (Análise IA) + Upload de Exames         */}
      {/* ================================================================= */}
      {step === 5 && (
        <div className="mt-6 space-y-6">
          <div className="rounded-2xl border border-wine-900/15 bg-cream-50 p-4">
            <p className="inline-flex items-center gap-1.5 font-sans text-[10.5px] font-bold tracking-[0.14em] text-wine-900 uppercase">
              <ShieldCheck className="h-4 w-4" />
              {ui.photoGuideTitle}
            </p>
            <div className="mt-2 grid items-center gap-4 sm:grid-cols-[1fr_minmax(0,260px)]">
              <p className="text-xs leading-relaxed text-ink-700">
                {ui.photoGuideBody}
              </p>
              <PhotoSetupIllustration className="w-full text-ink-700" />
            </div>
          </div>

          {/* 3 Slots de Fotos Corporais (Frente / Lateral / Costas) */}
          <div className="grid gap-4 md:grid-cols-3">
            {ui.photoSlots.map((slot) => {
              const uploaded = files.find((f) => f.category === slot.category);
              return (
                <div
                  key={slot.category}
                  className="flex flex-col justify-between rounded-[24px] border border-cream-300 bg-cream-50/40 p-4"
                >
                  <div>
                    <p className="font-sans text-xs font-bold text-wine-900">
                      {slot.title}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-ink-600">
                      {slot.tip}
                    </p>

                    {uploaded?.dataUrl ? (
                      <div className="relative mt-3 overflow-hidden rounded-2xl border border-wine-900/15 bg-white">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={uploaded.dataUrl}
                          alt={slot.title}
                          className="h-44 w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveFile(uploaded.id)}
                          aria-label="Remover foto"
                          className="absolute top-2 right-2 rounded-full bg-white/90 p-1.5 text-red-700 shadow-xs hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                      <div className="mt-3 flex justify-center rounded-2xl bg-white/80 py-2">
                        <PoseIllustration
                          pose={slot.category as "photo_front" | "photo_side" | "photo_back"}
                          className="h-36 w-auto text-ink-700"
                        />
                      </div>
                      <label className="mt-3 flex h-28 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-wine-900/20 bg-white/70 p-4 text-center transition-colors hover:border-wine-900/50 hover:bg-white">
                        {uploadingSlot === slot.category ? (
                          <Loader2 className="h-6 w-6 animate-spin text-wine-900" />
                        ) : (
                          <Camera className="h-6 w-6 text-wine-900/70" />
                        )}
                        <span className="mt-2 font-sans text-[11px] font-semibold text-wine-900">
                          Selecionar foto
                        </span>
                        <span className="mt-0.5 text-[10px] text-ink-500">
                          JPG, PNG ou WebP
                        </span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={(e) =>
                            handleFileUpload(slot.category, e.target.files)
                          }
                        />
                      </label>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Botão de Análise com IA das Fotos */}
          <div className="rounded-[24px] border border-wine-900/20 bg-white p-5 shadow-xs">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="inline-flex items-center gap-1.5 font-sans text-[10.5px] font-bold tracking-[0.14em] text-wine-900 uppercase">
                  <Sparkles className="h-3.5 w-3.5" />
                  Análise Antropométrica pelas Fotos
                </p>
                <p className="mt-1 text-xs text-ink-700">
                  Com as fotos de frente e de lado, estimamos cintura e quadril
                  pela silhueta usando sua altura ({answers.heightCm || "—"} cm)
                  como régua. A medição roda no seu próprio aparelho. As
                  medidas com fita, quando informadas, têm prioridade.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRunAiPhotoAnalysis}
                disabled={analyzingAi || bodyPhotos.length === 0}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-wine-900 px-5 py-2.5 font-sans text-[11px] font-semibold tracking-[0.1em] text-cream-50 uppercase shadow-soft transition-colors hover:bg-wine-800 disabled:opacity-45"
              >
                {analyzingAi ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {analyzingAi ? ui.analyzingBtn : ui.analyzeBtn}
              </button>
            </div>

            {aiAnalysis && (
              <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs">
                <p className="font-bold text-emerald-950">
                  Resultado ({aiAnalysis.mode === "gemini-vision" ? "Medidas + leitura visual por IA" : "Pré-análise antropométrica"} · Confiança: {aiAnalysis.confidenceLevel})
                </p>
                <p className="mt-1 text-emerald-900">
                  <strong>% Gordura estimada:</strong>{" "}
                  {aiAnalysis.estimatedBodyFatMin}% –{" "}
                  {aiAnalysis.estimatedBodyFatMax}% ·{" "}
                  <strong>Distribuição:</strong>{" "}
                  {aiAnalysis.fatDistributionPattern}
                </p>
                {aiAnalysis.estimatedWaistCm && aiAnalysis.estimatedHipCm && (
                  <p className="mt-1 text-emerald-900">
                    <strong>Medidas usadas no cálculo:</strong> Cintura{" "}
                    {aiAnalysis.estimatedWaistCm} cm · Quadril{" "}
                    {aiAnalysis.estimatedHipCm} cm
                  </p>
                )}
                {aiAnalysis.photoMeasurement && aiAnalysis.photoMeasurement.warnings.length > 0 && (
                  <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50/80 p-2.5 text-amber-950">
                    <p className="font-semibold">Medição pela silhueta:</p>
                    <ul className="mt-1 space-y-0.5">
                      {aiAnalysis.photoMeasurement.warnings.map((w) => (
                        <li key={w}>• {w}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {aiAnalysis.photoQuality && aiAnalysis.photoQuality.some((q) => !q.usable || q.issues.length > 0) && (
                  <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50/80 p-2.5 text-amber-950">
                    <p className="font-semibold">Ajustes sugeridos nas fotos:</p>
                    <ul className="mt-1 space-y-0.5">
                      {aiAnalysis.photoQuality
                        .filter((q) => !q.usable || q.issues.length > 0)
                        .map((q) => (
                          <li key={q.angle}>
                            • {q.angle === "photo_front" ? "Frontal" : q.angle === "photo_side" ? "Lateral" : "Posterior"}
                            {q.usable ? "" : " (refazer)"}: {q.issues.join("; ") || "fora do protocolo"}
                          </li>
                        ))}
                    </ul>
                  </div>
                )}
                <ul className="mt-2 space-y-1 text-emerald-950/90">
                  {aiAnalysis.clinicalObservations.map((obs) => (
                    <li key={obs}>• {obs}</li>
                  ))}
                </ul>
                <p className="mt-2 text-[10.5px] italic text-emerald-900/75">
                  {aiAnalysis.disclaimer}
                </p>
              </div>
            )}
          </div>

          {/* Upload de Exames Laboratoriais / Bioimpedância */}
          <div className="rounded-[24px] border border-cream-300 bg-cream-50/40 p-5">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <p className="font-sans text-xs font-bold text-wine-900">
                  {ui.examsUploadTitle}
                </p>
                <p className="mt-0.5 text-xs text-ink-600">
                  {ui.examsUploadSub}
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-wine-900/25 bg-white px-4 py-2 font-sans text-[11px] font-semibold text-wine-900 uppercase hover:bg-cream-100">
                <Upload className="h-3.5 w-3.5" />
                Anexar Exame (PDF/Imagem)
                <input
                  type="file"
                  multiple
                  accept="application/pdf,image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => handleFileUpload("lab_exam", e.target.files)}
                />
              </label>
            </div>

            {labExams.length > 0 && (
              <ul className="mt-3 space-y-2">
                {labExams.map((exam) => (
                  <li
                    key={exam.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-white px-3.5 py-2 text-xs"
                  >
                    <span className="inline-flex items-center gap-2 truncate text-wine-900">
                      <FileText className="h-4 w-4 shrink-0" />
                      <span className="truncate font-medium">
                        {exam.fileName}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveFile(exam.id)}
                      className="text-red-700 hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Consentimento LGPD ou Opção de Enviar Depois (Obrigatório na Etapa 6) */}
          <div className="space-y-3 rounded-2xl border border-cream-300 bg-white p-4">
            <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-ink-800">
              <input
                type="checkbox"
                checked={answers.photoPrivacyConsent}
                onChange={(e) =>
                  updateField("photoPrivacyConsent", e.target.checked)
                }
                className="mt-0.5 h-4 w-4 rounded border-wine-900 text-wine-900 focus:ring-wine-900"
              />
              <span>{ui.privacyConsentLabel} *</span>
            </label>

            {files.length === 0 && (
              <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-ink-600">
                <input
                  type="checkbox"
                  checked={answers.skipPhotosForNow}
                  onChange={(e) =>
                    updateField("skipPhotosForNow", e.target.checked)
                  }
                  className="mt-0.5 h-4 w-4 rounded border-wine-900 text-wine-900 focus:ring-wine-900"
                />
                <span>{ui.skipPhotosLabel}</span>
              </label>
            )}

            {fieldErrors.photoPrivacyConsent && (
              <p className="text-[11px] font-medium text-red-700">
                {fieldErrors.photoPrivacyConsent}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Rodapé de Navegação */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-cream-200 pt-6">
        <button
          type="button"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
          className="inline-flex items-center gap-1.5 rounded-full border border-wine-900/20 px-5 py-2.5 font-sans text-xs font-semibold text-wine-900 uppercase transition-colors hover:bg-cream-100 disabled:opacity-40"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {ui.prevBtn}
        </button>

        {step < 5 ? (
          <button
            type="button"
            onClick={handleNextStep}
            className="inline-flex items-center gap-2 rounded-full bg-wine-900 px-6 py-3 font-sans text-xs font-semibold tracking-[0.12em] text-cream-50 uppercase shadow-soft transition-colors hover:bg-wine-800"
          >
            {ui.nextBtn}
            <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => handleSave("submit")}
            disabled={busyAction !== null}
            className="inline-flex items-center gap-2 rounded-full bg-wine-900 px-7 py-3.5 font-sans text-xs font-semibold tracking-[0.12em] text-cream-50 uppercase shadow-soft transition-colors hover:bg-wine-800 disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {busyAction === "submit" ? ui.submitting : ui.submitBtn}
          </button>
        )}
      </div>
    </div>
  );
}
