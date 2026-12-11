import {
  type AiBodyAnalysisResult,
  type AnamnesisAnswers,
  type PatientUploadedFile,
} from "@/lib/anamnesis-schema";
import { type Locale } from "@/lib/i18n/context";
import {
  buildClinicalNutritionReport,
  type ClinicalNutritionReport,
} from "@/lib/nutrition-calculations";
import {
  BRAND_RGB,
  drawBmiGauge,
  drawCompositionBar,
  drawLetterheadPage,
  drawLetterheadPageNumbers,
  LETTERHEAD_CONTENT_BOTTOM,
  loadBrandAssets,
  drawMacrosBarChart,
} from "@/lib/pdf-brand";
import { SITE_URL } from "@/lib/site-config";

export interface ExportAnamnesisPdfParams {
  patientName: string;
  patientEmail: string;
  planName: string;
  orderId: string;
  answers: AnamnesisAnswers;
  aiAnalysis?: AiBodyAnalysisResult | null;
  files?: PatientUploadedFile[];
  submittedAt: string | null;
  locale: Locale;
}

function fmtNum(v: number | null, suffix = ""): string {
  if (v === null || !Number.isFinite(v)) return "—";
  return `${String(v).replace(".", ",")}${suffix}`;
}

export async function buildAnamnesisPdfBytes({
  patientName,
  patientEmail,
  planName,
  orderId,
  answers,
  aiAnalysis,
  files = [],
  submittedAt,
  locale,
}: ExportAnamnesisPdfParams): Promise<{
  bytes: Uint8Array;
  report: ClinicalNutritionReport;
}> {
  const { jsPDF } = await import("jspdf");
  await loadBrandAssets();
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const report = buildClinicalNutritionReport(answers, aiAnalysis);

  const marginX = 16;
  const maxWidth = 178;
  // Papel timbrado oficial em todas as páginas (modelo pré-consulta da Dra. Letícia)
  let y = drawLetterheadPage(doc);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(...BRAND_RGB.wine);
  doc.text("ANAMNESE · RELATÓRIO CLÍNICO", marginX, y);
  y += 7.5;
  doc.setFont("times", "bold");
  doc.setFontSize(20);
  doc.setTextColor(...BRAND_RGB.ink);
  doc.text(patientName || "Paciente", marginX, y);
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...BRAND_RGB.muted);
  const issuedLabel = new Date(submittedAt ?? Date.now()).toLocaleDateString("pt-BR");
  doc.text(`${issuedLabel}  ·  Pré-consulta: ${planName}`, marginX, y);
  y += 4;
  doc.setDrawColor(...BRAND_RGB.cream);
  doc.setLineWidth(0.4);
  doc.line(marginX, y, marginX + maxWidth, y);
  y += 4.5;
  doc.setFontSize(7.2);
  doc.text("Registro clínico organizado para consulta e acompanhamento", marginX, y);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...BRAND_RGB.ink);
  doc.text("Histórico · contexto · conduta", marginX + maxWidth, y, { align: "right" });
  y += 3;
  doc.line(marginX, y, marginX + maxWidth, y);
  y += 8;

  const ensureSpace = (needed: number) => {
    if (y + needed > LETTERHEAD_CONTENT_BOTTOM) {
      doc.addPage();
      y = drawLetterheadPage(doc);
    }
  };

  // Bloco de identificação do paciente
  doc.setFillColor(...BRAND_RGB.offWhite);
  doc.roundedRect(marginX, y - 3, maxWidth, 21, 3, 3, "F");
  doc.setTextColor(...BRAND_RGB.wineDark);
  doc.setFontSize(8.8);

  doc.setFont("helvetica", "bold");
  doc.text("PACIENTE:", marginX + 4, y + 2.5);
  doc.setFont("helvetica", "normal");
  doc.text(`${patientName}  (${patientEmail})`, marginX + 24, y + 2.5);

  doc.setFont("helvetica", "bold");
  doc.text("PERFIL:", marginX + 4, y + 8.5);
  doc.setFont("helvetica", "normal");
  doc.text(
    `${answers.biologicalSex === "female" ? "Feminino" : "Masculino"} · ${
      answers.ageYears || "—"
    } anos · ${answers.weightKg || "—"} kg · ${answers.heightCm || "—"} cm`,
    marginX + 24,
    y + 8.5
  );

  doc.setFont("helvetica", "bold");
  doc.text("PLANO:", marginX + 4, y + 14.5);
  doc.setFont("helvetica", "normal");
  const dateText = submittedAt
    ? new Date(submittedAt).toLocaleString(locale)
    : new Date().toLocaleString(locale);
  doc.text(
    `${planName} · Pedido #${orderId} · Emitido em ${dateText}`,
    marginX + 24,
    y + 14.5
  );

  y += 24;

  // 4 Cards KPI Clínicos
  const kpis = [
    {
      label: "IMC (OMS)",
      value: fmtNum(report.bmi, " kg/m²"),
      sub: report.bmiClassification.slice(0, 26),
    },
    {
      label: "IDADE METABÓLICA",
      value:
        report.metabolicAgeYears !== null
          ? `${report.metabolicAgeYears} anos`
          : "—",
      sub:
        report.metabolicAgeDeltaYears !== null
          ? `${report.metabolicAgeDeltaYears > 0 ? "+" : ""}${report.metabolicAgeDeltaYears} anos vs. real`
          : "Estimativa educativa",
    },
    {
      label: "% GORDURA EST.",
      value: fmtNum(report.bodyFatPercent, "%"),
      sub: report.bodyFatClassification.slice(0, 26),
    },
    {
      label: "SCORE DE HÁBITOS",
      value: `${report.lifestyleScore} / 100`,
      sub: `Sono ${fmtNum(report.estimatedSleepHours, "h")} · Água ${fmtNum(report.currentWaterLiters, "L")}`,
    },
  ];

  const cardW = (maxWidth - 9) / 4;
  kpis.forEach((kpi, idx) => {
    const cx = marginX + idx * (cardW + 3);
    doc.setFillColor(...BRAND_RGB.cream);
    doc.roundedRect(cx, y, cardW, 19.5, 2.5, 2.5, "F");
    doc.setTextColor(...BRAND_RGB.wine);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.1);
    doc.text(kpi.label, cx + 3, y + 5.2);

    doc.setFontSize(11.8);
    doc.text(kpi.value, cx + 3, y + 11.8);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.6);
    doc.setTextColor(70, 52, 56);
    doc.text(kpi.sub, cx + 3, y + 16.8);
  });

  y += 25;

  // Bloco Visual de Gráficos (IMC + Macros + Composição Corporal)
  ensureSpace(48);
  doc.setFillColor(253, 250, 247);
  doc.setDrawColor(...BRAND_RGB.cream);
  doc.roundedRect(marginX, y - 2, maxWidth, 46, 3, 3, "FD");
  const halfW = (maxWidth - 14) / 2;
  drawBmiGauge(doc, marginX + 4, y + 3, halfW, report.bmi);
  drawCompositionBar(
    doc,
    marginX + 8 + halfW,
    y + 3,
    halfW,
    report.leanMassKg,
    report.fatMassKg,
    report.bodyFatPercent
  );
  drawMacrosBarChart(
    doc,
    marginX + 4,
    y + 24,
    maxWidth - 8,
    report.proteinGrams,
    report.carbsGrams,
    report.fatGrams
  );
  y += 51;

  const drawSectionHeader = (title: string) => {
    ensureSpace(15);
    doc.setFillColor(...BRAND_RGB.wine);
    doc.roundedRect(marginX, y - 4, maxWidth, 7.2, 1.8, 1.8, "F");
    doc.setTextColor(...BRAND_RGB.offWhite);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text(title, marginX + 3.5, y + 1.1);
    y += 7.8;
  };

  const drawKeyValueTable = (rows: Array<[string, string]>) => {
    rows.forEach(([label, val], idx) => {
      const safeVal = val.trim() || "Não informado";
      const lines = doc.splitTextToSize(safeVal, maxWidth - 58);
      const rowH = Math.max(5.6, lines.length * 4.1 + 1.8);
      ensureSpace(rowH + 1);

      if (idx % 2 === 0) {
        doc.setFillColor(251, 247, 243);
        doc.rect(marginX, y - 3.6, maxWidth, rowH, "F");
      }

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(...BRAND_RGB.wine);
      doc.text(label, marginX + 2.5, y);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.4);
      doc.setTextColor(...BRAND_RGB.ink);
      doc.text(lines, marginX + 56, y);

      y += rowH;
    });
    y += 3;
  };

  // TABELA A: Cálculos Energéticos, Macros e Hidratação
  drawSectionHeader("1. CÁLCULOS METABÓLICOS, CALORIAS E MACRONUTRIENTES");
  drawKeyValueTable([
    [
      "TMB Mifflin-St Jeor",
      `${report.bmrMifflinKcal ?? "—"} kcal/dia (padrão-ouro clínico)`,
    ],
    ["TMB Harris-Benedict", `${report.bmrHarrisBenedictKcal ?? "—"} kcal/dia`],
    [
      "TMB Katch-McArdle",
      report.bmrKatchMcArdleKcal
        ? `${report.bmrKatchMcArdleKcal} kcal/dia (baseada na massa magra)`
        : "Requer % de gordura corporal",
    ],
    [
      "GET / TDEE Estimado",
      `${report.tdeeKcal ?? "—"} kcal/dia (Fator de atividade ${report.activityMultiplier}x)`,
    ],
    [
      "Meta Calórica Sugerida",
      `${report.suggestedTargetKcal ?? "—"} kcal/dia — ${report.targetCalorieRationale}`,
    ],
    [
      "Macronutrientes Alvo",
      `Proteínas: ${report.proteinGrams ?? "—"}g (${report.proteinGramsPerKg} g/kg) | Gorduras: ${report.fatGrams ?? "—"}g (${report.fatGramsPerKg} g/kg) | Carboidratos: ${report.carbsGrams ?? "—"}g | Fibras: ${report.fiberGrams ?? "—"}g`,
    ],
    [
      "Hidratação (Meta x Atual)",
      `Meta: ${fmtNum(report.idealWaterLiters, " L/dia")} | Atual: ${fmtNum(report.currentWaterLiters, " L/dia")} | Saldo: ${
        report.waterGapLiters !== null
          ? `${report.waterGapLiters >= 0 ? "+" : ""}${fmtNum(report.waterGapLiters, " L")}`
          : "—"
      }`,
    ],
  ]);

  // TABELA B: Antropometria & Risco OMS
  drawSectionHeader("2. ANTROPOMETRIA, COMPOSIÇÃO CORPORAL E RISCO OMS");
  drawKeyValueTable([
    [
      "Faixa de Peso Saudável",
      `${fmtNum(report.healthyWeightMinKg, " kg")} a ${fmtNum(report.healthyWeightMaxKg, " kg")} | Peso Ideal (Devine): ${fmtNum(report.idealWeightDevineKg, " kg")}`,
    ],
    [
      "Composição Estimada",
      `% Gordura Principal: ${fmtNum(report.bodyFatPercent, "%")} (${report.bodyFatMethod}) | Massa Magra: ${fmtNum(report.leanMassKg, " kg")} | Massa Gorda: ${fmtNum(report.fatMassKg, " kg")}`,
    ],
    [
      "Comparativo de Fórmulas (%G)",
      `US Navy (Circunferências): ${fmtNum(report.bodyFatUsNavyPercent, "%")}  |  Deurenberg (IMC + Idade + Sexo): ${fmtNum(report.bodyFatDeurenbergPercent, "%")}`,
    ],
    [
      "Circunferências (cm)",
      `Cintura: ${fmtNum(report.waistCm, " cm")} · Quadril: ${fmtNum(report.hipCm, " cm")} · Pescoço: ${fmtNum(report.neckCm, " cm")} · Braço: ${answers.armCm || "—"} cm · Coxa: ${answers.thighCm || "—"} cm`,
    ],
    [
      "RCQ (Cintura / Quadril)",
      `${fmtNum(report.waistHipRatio)} — ${report.waistHipRisk}`,
    ],
    [
      "RCE (Cintura / Estatura)",
      `${fmtNum(report.waistHeightRatio)} — ${report.waistHeightRisk}`,
    ],
    ["Risco pela Cintura (OMS)", report.waistCircumferenceRisk],
    [
      "Idade Metabólica",
      `${report.metabolicAgeYears ?? "—"} anos — ${report.metabolicAgeNote}`,
    ],
  ]);

  // PONTOS DE ATENÇÃO CLÍNICA
  if (report.clinicalFlags.length > 0) {
    drawSectionHeader("3. PONTOS DE ATENÇÃO CLÍNICA IDENTIFICADOS");
    for (const flag of report.clinicalFlags) {
      const lines = doc.splitTextToSize(`• ${flag}`, maxWidth - 6);
      ensureSpace(lines.length * 4.3 + 2);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.4);
      doc.setTextColor(...BRAND_RGB.wine);
      doc.text(lines, marginX + 3, y);
      y += lines.length * 4.3 + 1.4;
    }
    y += 2;
  }

  // REGISTRO FOTOGRÁFICO + IMAGENS EMBUTIDAS + LINKS DE DOWNLOAD
  const photoFiles = files.filter((f) => f.category !== "lab_exam");
  const examFiles = files.filter((f) => f.category === "lab_exam");

  if (photoFiles.length > 0 || aiAnalysis) {
    drawSectionHeader("4. AVALIAÇÃO FOTOGRÁFICA, ANEXOS E LINKS DE DOWNLOAD");

    if (photoFiles.length > 0) {
      ensureSpace(64);
      const slotW = (maxWidth - 8) / 3;
      photoFiles.slice(0, 3).forEach((photo, idx) => {
        const px = marginX + idx * (slotW + 4);
        const angleLabel =
          photo.category === "photo_front"
            ? "Frontal (Frente)"
            : photo.category === "photo_side"
              ? "Lateral (Perfil)"
              : "Posterior (Costas)";

        doc.setFillColor(...BRAND_RGB.offWhite);
        doc.roundedRect(px, y, slotW, 56, 2.5, 2.5, "F");

        if (photo.dataUrl && photo.dataUrl.startsWith("data:image/")) {
          try {
            const format = photo.dataUrl.includes("image/png") ? "PNG" : "JPEG";
            doc.addImage(photo.dataUrl, format, px + 2, y + 2, slotW - 4, 42);
          } catch {
            doc.setFontSize(7.5);
            doc.setTextColor(...BRAND_RGB.muted);
            doc.text("Imagem anexada na pasta", px + 4, y + 24);
          }
        }

        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.6);
        doc.setTextColor(...BRAND_RGB.wine);
        doc.text(angleLabel, px + 2.5, y + 48.2);

        const downloadUrl = photo.storagePath
          ? `${SITE_URL}/admin?acesso=nutri&arquivo=${encodeURIComponent(photo.storagePath)}`
          : `${SITE_URL}/paciente`;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(6.8);
        doc.setTextColor(32, 92, 168);
        doc.textWithLink("Baixar foto original ↗", px + 2.5, y + 53, {
          url: downloadUrl,
        });
      });
      y += 61;
    }

    if (aiAnalysis) {
      drawKeyValueTable([
        [
          "Faixa % Gordura Visual",
          `${fmtNum(aiAnalysis.estimatedBodyFatMin, "%")} a ${fmtNum(aiAnalysis.estimatedBodyFatMax, "%")} (média ${fmtNum(aiAnalysis.estimatedBodyFatMid, "%")}) · Confiança: ${aiAnalysis.confidenceLevel.toUpperCase()}`,
        ],
        ["Padrão de Distribuição", aiAnalysis.fatDistributionPattern],
        [
          "Proporções Estimadas",
          `Cintura: ${fmtNum(aiAnalysis.estimatedWaistCm, " cm")} | Quadril: ${fmtNum(aiAnalysis.estimatedHipCm, " cm")}`,
        ],
        ["Postura e Simetria", aiAnalysis.postureAndSymmetryNotes],
        ["Observações Técnicas", aiAnalysis.clinicalObservations.join(" | ")],
        ["Nota de Responsabilidade", aiAnalysis.disclaimer],
      ]);
    }
  }

  // LISTA NUMERADA COMPLETA CHAVE: VALOR (TODAS AS RESPOSTAS DO FORMULÁRIO)
  drawSectionHeader("5. FORMULÁRIO COMPLETO DO PACIENTE (LISTA NUMERADA CHAVE: VALOR)");

  const conditionsCombined = [
    ...answers.diagnosedConditions.filter((c) => c !== "Outros"),
    answers.otherConditions.trim(),
  ]
    .filter(Boolean)
    .join(", ");

  const symptomsCombined = [
    ...(answers.frequentSymptoms ?? []).filter((s) => s !== "Outros"),
    (answers.otherSymptoms ?? "").trim(),
  ]
    .filter(Boolean)
    .join(", ");

  const dietaryPatternLabel =
    answers.dietaryPattern === "como_de_tudo" ||
    answers.dietaryPattern === "onivoro"
      ? "Como de tudo"
      : answers.dietaryPattern;

  const mealRecallRows: Array<[string, string]> =
    answers.mealRecallEntries && answers.mealRecallEntries.length > 0
      ? answers.mealRecallEntries.map((m, idx) => [
          `Refeição ${idx + 1} (${m.label}${m.time ? ` - ${m.time}` : ""})`,
          m.description.trim() || "Não informado",
        ])
      : [
          [
            "Recordatório de um dia alimentar típico",
            answers.currentEatingRecall || "Não informado",
          ],
        ];

  const numberedEntries: Array<[string, string]> = [
    ["Nome completo", patientName],
    ["E-mail de cadastro", patientEmail],
    ["Plano contratado / Pedido", `${planName} (#${orderId})`],
    ["Sexo biológico", answers.biologicalSex === "female" ? "Feminino" : "Masculino"],
    ["Idade", `${answers.ageYears || "—"} anos`],
    ["Peso atual", `${answers.weightKg || "—"} kg`],
    ["Altura", `${answers.heightCm || "—"} cm`],
    ["Peso desejado (meta)", answers.targetWeightKg ? `${answers.targetWeightKg} kg` : "Não informado"],
    ["Circunferência da cintura", answers.waistCm ? `${answers.waistCm} cm` : "Não informada"],
    ["Circunferência do quadril", answers.hipCm ? `${answers.hipCm} cm` : "Não informada"],
    ["Circunferência do pescoço", answers.neckCm ? `${answers.neckCm} cm` : "Não informada"],
    ["Circunferência do braço", answers.armCm ? `${answers.armCm} cm` : "Não informada"],
    ["Circunferência da coxa", answers.thighCm ? `${answers.thighCm} cm` : "Não informada"],
    ["Objetivo principal", answers.primaryGoal],
    ["Histórico de dietas anteriores", answers.dietHistory],
    ["Descrição detalhada da meta", answers.goalDetails || "Não informado"],
    ["Profissão", answers.profession?.trim() || "Não informada"],
    ["Estado civil", answers.maritalStatus?.trim() || "Não informado"],
    ["Horário que acorda", answers.wakeUpTime],
    ["Horário que dorme", answers.sleepTime],
    ["Qualidade do sono", answers.sleepQuality],
    ["Horas de sono por noite", answers.sleepHours?.trim() || "Não informado"],
    ["Rotina de trabalho / estudos", answers.workRoutine],
    ["Descrição da rotina de trabalho", answers.workRoutineDetails?.trim() || "Não informada"],
    ["Consumo médio diário de água", `${answers.waterLiters || "—"} L/dia`],
    ["Nível de estresse atual", answers.stressLevel],
    ["Consumo de álcool", answers.alcoholIntake],
    ["Consumo de café / cafeína", answers.caffeineIntake],
    ["Tabagismo / Vape", answers.smokingStatus],
    ["Fator de atividade física (GET)", answers.activityFactor],
    ["Prática regular de exercícios", answers.trainsRegularly],
    ["Modalidades de treino", answers.workoutTypes || "Não informado"],
    ["Frequência semanal de treinos", `${answers.workoutFrequency}x/semana`],
    ["Intensidade dos treinos", answers.workoutIntensity],
    ["Horário habitual de treino", answers.workoutTimeOfDay],
    ["Duração média do treino", `${answers.workoutDurationMin || "—"} min`],
    ["Condições clínicas diagnosticadas", conditionsCombined || "Nenhuma informada"],
    [
      "Sintomas frequentes no dia a dia",
      symptomsCombined || "Nenhum informado",
    ],
    ["Medicamentos e suplementos atuais", answers.medicationsAndSupplements || "Nenhum"],
    ["Alergias e intolerâncias alimentares", answers.allergiesIntolerances || "Nenhuma"],
    ["Funcionamento intestinal", answers.bowelHabit],
    ["Exames de sangue recentes", answers.recentExams],
    ["Saúde da mulher / ciclo", answers.womensHealthNotes || "Não informado"],
    ["Refeições por dia na prática", `${answers.mealsPerDay}`],
    ["Padrão / preferência alimentar", dietaryPatternLabel],
    ["Forma de preparo das refeições", answers.cookingAvailability],
    ["Estilo de orçamento / praticidade", answers.budgetStyle],
    ["Horário de maior fome / beliscos", answers.peakHungerTime],
    ...mealRecallRows,
    ["Alimentos preferidos (manter no plano)", answers.favoriteFoods || "Não informado"],
    ["Alimentos que não gosta / evita", answers.dislikedFoods || "Não informado"],
    ["Maiores desafios / finais de semana", answers.weekendChallenges || "Não informado"],
    ["Observações finais para a Dra. Letícia", answers.additionalNotes || "Nenhuma"],
    [
      "Fotos corporais enviadas",
      photoFiles.length > 0
        ? photoFiles.map((p) => `${p.category} (${p.fileName})`).join(" | ")
        : "Optou por enviar depois",
    ],
    [
      "Exames laboratoriais anexados",
      examFiles.length > 0
        ? examFiles.map((e) => e.fileName).join(" | ")
        : "Nenhum exame anexado",
    ],
  ];

  numberedEntries.forEach(([key, value], idx) => {
    const lineText = `${idx + 1}. ${key}: ${value}`;
    const wrapped = doc.splitTextToSize(lineText, maxWidth - 6);
    const blockH = wrapped.length * 4.1 + 1.4;
    ensureSpace(blockH + 1);

    if (idx % 2 === 0) {
      doc.setFillColor(251, 247, 243);
      doc.rect(marginX, y - 3.4, maxWidth, blockH, "F");
    }

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.2);
    doc.setTextColor(...BRAND_RGB.ink);
    doc.text(wrapped, marginX + 3, y);
    y += blockH;
  });

  drawLetterheadPageNumbers(doc, "Documento confidencial (LGPD)");

  const arrayBuffer = doc.output("arraybuffer");
  return { bytes: new Uint8Array(arrayBuffer), report };
}

export async function downloadAnamnesisPdf(
  params: ExportAnamnesisPdfParams
): Promise<void> {
  const { bytes } = await buildAnamnesisPdfBytes(params);
  const blob = new Blob([bytes.buffer as ArrayBuffer], {
    type: "application/pdf",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `relatorio-clinico-${params.orderId.toLowerCase()}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
