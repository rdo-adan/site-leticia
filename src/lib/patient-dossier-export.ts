import {
  buildAnamnesisPdfBytes,
  type ExportAnamnesisPdfParams,
} from "@/lib/anamnesis-pdf";
import { type ClinicalNutritionReport } from "@/lib/nutrition-calculations";
import {
  createZipArchive,
  dataUrlToUint8Array,
  type ZipEntryInput,
} from "@/lib/zip-builder";

function slugifyName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40) || "Paciente";
}

function buildDietSystemNotesText(
  params: ExportAnamnesisPdfParams,
  report: ClinicalNutritionReport
): string {
  const lines = [
    "================================================================",
    `DOSSIÊ CLÍNICO DO PACIENTE — DRA. LETÍCIA CABEÇA (CRN-7 20308)`,
    "================================================================",
    `Paciente: ${params.patientName} (${params.patientEmail})`,
    `Plano: ${params.planName} | Pedido: #${params.orderId}`,
    `Sexo biológico: ${params.answers.biologicalSex === "female" ? "Feminino" : "Masculino"} | Idade: ${params.answers.ageYears} anos`,
    `Peso: ${params.answers.weightKg} kg | Altura: ${params.answers.heightCm} cm | Meta: ${params.answers.targetWeightKg || "—"} kg`,
    "",
    "--- ÍNDICES CALCULADOS (REFERÊNCIA DIETSYSTEM) ---",
    `• IMC: ${report.bmi ?? "—"} kg/m² (${report.bmiClassification})`,
    `• Faixa peso saudável: ${report.healthyWeightMinKg ?? "—"} a ${report.healthyWeightMaxKg ?? "—"} kg | Peso ideal Devine: ${report.idealWeightDevineKg ?? "—"} kg`,
    `• TMB Mifflin-St Jeor: ${report.bmrMifflinKcal ?? "—"} kcal | Harris-Benedict: ${report.bmrHarrisBenedictKcal ?? "—"} kcal | Katch-McArdle: ${report.bmrKatchMcArdleKcal ?? "—"} kcal`,
    `• GET / TDEE (${report.activityMultiplier}x): ${report.tdeeKcal ?? "—"} kcal/dia`,
    `• Meta calórica sugerida: ${report.suggestedTargetKcal ?? "—"} kcal/dia (${report.targetCalorieRationale})`,
    `• Macros sugeridos: P ${report.proteinGrams ?? "—"}g | G ${report.fatGrams ?? "—"}g | C ${report.carbsGrams ?? "—"}g | Fibras ${report.fiberGrams ?? "—"}g`,
    `• Hidratação: meta ${report.idealWaterLiters ?? "—"} L/dia vs atual ${report.currentWaterLiters ?? "—"} L/dia`,
    `• % Gordura corporal: ${report.bodyFatPercent ?? "—"}% (${report.bodyFatMethod}) | Massa magra: ${report.leanMassKg ?? "—"} kg | Massa gorda: ${report.fatMassKg ?? "—"} kg`,
    `• RCQ: ${report.waistHipRatio ?? "—"} (${report.waistHipRisk}) | RCE: ${report.waistHeightRatio ?? "—"} (${report.waistHeightRisk})`,
    `• Idade metabólica estimada: ${report.metabolicAgeYears ?? "—"} anos | Score de hábitos: ${report.lifestyleScore}/100`,
    "",
    "--- ALERTAS CLÍNICOS ---",
    ...(report.clinicalFlags.length > 0
      ? report.clinicalFlags.map((f) => `! ${f}`)
      : ["Nenhum alerta crítico identificado automaticamente."]),
    "",
    "--- ANÁLISE VISUAL IA (FOTOS) ---",
    params.aiAnalysis
      ? [
          `Modo: ${params.aiAnalysis.mode} | Fotos: ${params.aiAnalysis.photosAnalyzedCount} | Confiança: ${params.aiAnalysis.confidenceLevel}`,
          `Faixa %G estimada: ${params.aiAnalysis.estimatedBodyFatMin}% – ${params.aiAnalysis.estimatedBodyFatMax}%`,
          `Distribuição: ${params.aiAnalysis.fatDistributionPattern}`,
          `Observações: ${params.aiAnalysis.clinicalObservations.join(" ; ")}`,
        ].join("\n")
      : "Sem análise visual por IA realizada.",
    "",
    "--- RECORDATÓRIO ALIMENTAR ATUAL ---",
    params.answers.currentEatingRecall || "Não informado",
    "",
    "--- PREFERÊNCIAS E AVERSÕES ---",
    `Ama / manter: ${params.answers.favoriteFoods || "Não informado"}`,
    `Evita / não come: ${params.answers.dislikedFoods || "Não informado"}`,
    `Alergias / intolerâncias: ${params.answers.allergiesIntolerances || "Nenhuma"}`,
  ];

  return lines.join("\n");
}

/**
 * Gera e faz download da Pasta Completa do Paciente (.ZIP) contendo:
 * 1. Relatório Clínico Completo em PDF (com todos os cálculos estilo DietSystem + parecer IA)
 * 2. Dados estruturados da Anamnese (.JSON)
 * 3. Resumo pronto para colar no prontuário DietSystem (.TXT)
 * 4. Pasta fotos/ com as fotos corporais enviadas pelo paciente
 * 5. Pasta exames/ com exames laboratoriais / arquivos enviados
 */
export async function downloadPatientDossierZip(
  params: ExportAnamnesisPdfParams
): Promise<void> {
  const folderName = `Pasta_${slugifyName(params.patientName)}_${params.orderId.toUpperCase()}`;
  const encoder = new TextEncoder();

  const { bytes: pdfBytes, report } = await buildAnamnesisPdfBytes(params);

  const entries: ZipEntryInput[] = [
    {
      path: `${folderName}/01_Relatorio_Clinico_Completo_Dra_Leticia.pdf`,
      data: pdfBytes,
    },
    {
      path: `${folderName}/02_Formulario_Anamnese_Dados.json`,
      data: encoder.encode(
        JSON.stringify(
          {
            patient: {
              name: params.patientName,
              email: params.patientEmail,
              planName: params.planName,
              orderId: params.orderId,
              submittedAt: params.submittedAt,
            },
            answers: params.answers,
            clinicalReport: report,
            aiBodyAnalysis: params.aiAnalysis ?? null,
            attachedFiles: (params.files ?? []).map((f) => ({
              category: f.category,
              fileName: f.fileName,
              mimeType: f.mimeType,
              sizeBytes: f.sizeBytes,
              storagePath: f.storagePath ?? null,
            })),
          },
          null,
          2
        )
      ),
    },
    {
      path: `${folderName}/03_Resumo_Prontuario_DietSystem.txt`,
      data: encoder.encode(buildDietSystemNotesText(params, report)),
    },
  ];

  // Inclui fotos corporais e exames enviados dentro de subpastas organizadas
  for (const file of params.files ?? []) {
    if (!file.dataUrl) continue;
    const fileBytes = dataUrlToUint8Array(file.dataUrl);
    const safeName = file.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
    const subfolder = file.category === "lab_exam" ? "exames" : "fotos";
    const prefix =
      file.category === "photo_front"
        ? "01_frente_"
        : file.category === "photo_side"
          ? "02_lateral_"
          : file.category === "photo_back"
            ? "03_costas_"
            : "";

    entries.push({
      path: `${folderName}/${subfolder}/${prefix}${safeName}`,
      data: fileBytes,
    });
  }

  const zipBytes = createZipArchive(entries);
  const blob = new Blob([zipBytes.buffer as ArrayBuffer], {
    type: "application/zip",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${folderName}.zip`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
