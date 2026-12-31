export interface AudiencePoint {
  title: string;
  description: string;
}

export interface PlanRecord {
  slug: "start-nutri" | "lc30" | "lc60";
  name: string;
  badge: string;
  subtitle: string;
  shortDescription: string;
  priceCents: number;
  consultationsCount: number;
  whatsappSupportDays: number;
  deliverySlaText: string;
  highlights: string[];
  audiencePoints: AudiencePoint[];
  includedItems: string[];
  theme: "wine" | "cream";
}

/**
 * Catálogo inicial fiel a Cópia de Dra. Letícia Cabeça.pdf + Formulario.pdf.
 * Quando o Supabase estiver configurado, o site lê dinamicamente da tabela `plans`
 * e usa este catálogo apenas como fallback resiliente.
 */
export const DEFAULT_PLANS: PlanRecord[] = [
  {
    slug: "start-nutri",
    name: "Start Nutri",
    badge: "Consultoria Nutricional",
    subtitle: "SEM VIDEOCHAMADA",
    shortDescription:
      "Serviço de planejamento alimentar 100% online e assíncrono (sem videochamada), indicado para quem busca organização nutricional prática com base na sua rotina e objetivos.",
    priceCents: 10000,
    consultationsCount: 0,
    whatsappSupportDays: 0,
    deliverySlaText: "Entrega: até 5 dias úteis após o preenchimento do questionário",
    highlights: [
      "Planejamento alimentar individualizado",
      "Lista de substituições e materiais de apoio na Área do Paciente",
      "Entrega: até 5 dias úteis após o preenchimento do questionário",
    ],
    audiencePoints: [
      {
        title: "Rotina corrida",
        description:
          "Quem precisa de organização alimentar prática sem encaixar uma consulta ao vivo na agenda.",
      },
      {
        title: "Primeiro passo",
        description:
          "Quem quer iniciar uma mudança alimentar com orientação individualizada e investimento acessível.",
      },
      {
        title: "Autonomia no dia a dia",
        description:
          "Quem prefere responder a um questionário detalhado e acompanhar tudo pela Área do Paciente.",
      },
      {
        title: "Segurança nas escolhas",
        description:
          "Quem busca um plano estruturado com lista de substituições para não ficar na dúvida na hora de comer.",
      },
    ],
    includedItems: [
      "Análise completa do questionário detalhado (rotina, preferências, histórico e treinos)",
      "Cálculo e elaboração de plano alimentar individualizado com lista de substituições",
      "Acesso ao plano e materiais de apoio pela Área do Paciente",
      "Prazo de entrega: até 5 dias úteis após o preenchimento completo do formulário",
    ],
    theme: "wine",
  },
  {
    slug: "lc30",
    name: "LC30",
    badge: "Acompanhamento Mensal",
    subtitle: "1 CONSULTA",
    shortDescription:
      "Atendimento nutricional individualizado por videochamada (duração média de 50 a 60 minutos) com foco em investigação clínica, ajuste de hábitos e estratégia nutricional personalizada.",
    priceCents: 20000,
    consultationsCount: 1,
    whatsappSupportDays: 30,
    deliverySlaText: "Plano na Área do Paciente em até 48h após a consulta",
    highlights: [
      "Atendimento por videochamada com foco em investigação clínica",
      "Ajuste de hábitos e estratégia personalizada",
      "Plano na Área do Paciente em até 48h após a consulta",
      "Materiais complementares e suporte via WhatsApp por 30 dias",
    ],
    audiencePoints: [
      {
        title: "Investigação clínica",
        description:
          "Quem busca uma avaliação aprofundada por videochamada, com escuta atenta e estratégia personalizada.",
      },
      {
        title: "Acompanhamento próximo",
        description:
          "Quem quer ajustar hábitos ao longo de 30 dias com suporte pelo WhatsApp para tirar dúvidas no dia a dia.",
      },
      {
        title: "Plano estruturado e prático",
        description:
          "Quem deseja receber o plano alimentar na Área do Paciente em até 48h após a consulta, com clareza para aplicar na rotina.",
      },
      {
        title: "Evolução contínua",
        description:
          "Quem procura um mês de direcionamento para construir constância e testar ajustes com segurança.",
      },
    ],
    includedItems: [
      "Pré-consulta com questionário clínico e guia de avaliação física por fotos/medidas",
      "Consulta online ao vivo (50 a 60 min) para anamnese aprofundada e definição de metas",
      "Plano alimentar individualizado liberado na Área do Paciente em até 48h após a consulta",
      "Materiais complementares e suporte via WhatsApp por 30 dias para dúvidas sobre o plano",
    ],
    theme: "cream",
  },
  {
    slug: "lc60",
    name: "LC60",
    badge: "Acompanhamento Bimestral",
    subtitle: "2 CONSULTAS",
    shortDescription:
      "Programa de acompanhamento contínuo com duração de 60 dias, voltado para evolução consistente, ajustes periódicos de estratégia e suporte próximo na adesão ao plano.",
    priceCents: 36000,
    consultationsCount: 2,
    whatsappSupportDays: 60,
    deliverySlaText: "Plano na Área do Paciente em até 48h após cada consulta",
    highlights: [
      "Atendimento por videochamada com foco em investigação clínica",
      "Ajuste de hábitos e estratégia personalizada",
      "Plano na Área do Paciente em até 48h após a consulta",
      "Materiais complementares e suporte via WhatsApp por 60 dias",
    ],
    audiencePoints: [
      {
        title: "Processo com mais tempo e ajustes",
        description:
          "Quem busca acompanhamento bimestral com duas consultas para reavaliar respostas e refinar a estratégia com calma.",
      },
      {
        title: "Investigação clínica aprofundada",
        description:
          "Quem precisa de avaliação detalhada por videochamada e quer tempo para observar exames, sintomas e hábitos no dia a dia.",
      },
      {
        title: "Suporte contínuo por 60 dias",
        description:
          "Quem valoriza ter acompanhamento próximo pelo WhatsApp durante dois meses para manter a constância e tirar dúvidas.",
      },
      {
        title: "Evolução sustentável",
        description:
          "Quem quer construir mudanças reais e duradouras, com plano na Área do Paciente em até 48h e ajustes ao longo do percurso.",
      },
    ],
    includedItems: [
      "2 consultas online ao vivo (consulta inicial + reavaliação e ajuste de rota após 30 dias)",
      "Avaliação evolutiva por fotos e medidas na Área do Paciente (30 e 60 dias)",
      "Uma atualização do plano alimentar e lista de substituições após 30 dias, conforme sua resposta metabólica e rotina",
      "Suporte direto via WhatsApp durante todo o período de 60 dias para dúvidas e ajustes pontuais",
    ],
    theme: "wine",
  },
];

export function getDefaultPlanBySlug(slug: string): PlanRecord | undefined {
  return DEFAULT_PLANS.find((p) => p.slug === slug);
}
