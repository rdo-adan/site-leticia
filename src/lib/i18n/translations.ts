import type { Locale } from "@/lib/i18n/context";
import type { AudiencePoint } from "@/lib/plans-data";

export interface PlanTranslation {
  badge: string;
  subtitle: string;
  shortDescription: string;
  deliverySlaText: string;
  highlights: string[];
  audiencePoints: AudiencePoint[];
  includedItems: string[];
}

export interface SiteDictionary {
  nav: {
    brandSubtitle: string;
    home: string;
    about: string;
    plans: string;
    materials: string;
    contact: string;
    patientArea: string;
    patientShort: string;
    enroll: string;
    openMenu: string;
    closeMenu: string;
    languageAria: string;
  };
  footer: {
    subtitle: string;
    about: string;
    plans: string;
    materials: string;
    enroll: string;
    patientArea: string;
    contact: string;
    lgpd: string;
    rights: string;
    adminPanel: string;
  };
  home: {
    heroEyebrow: string;
    heroTitle: string;
    heroSubtitlePrefix: string;
    heroSubtitleBold: string;
    heroSubtitleSuffix: string;
    heroCta: string;
    heroAboutLink: string;
    heroTrust: string[];
    heroBadgeSub: string;
    objectivesEyebrow: string;
    objectivesTitle: string;
    objectives: string[];
    approachEyebrow: string;
    approachTitle: string;
    approachP1: string;
    approachP2Prefix: string;
    approachP2Bold: string;
    approachP2Suffix: string;
    approachP3Prefix: string;
    approachP3Mid: string;
    approachP3Suffix: string;
    approachCta: string;
    resultsEyebrow: string;
    resultsTitle: string;
    results: Array<{ title: string; description: string }>;
    advantagesEyebrow: string;
    advantagesTitle: string;
    advantagesSubtitle: string;
    advantagesCta: string;
    advantages: Array<{ number: string; title: string; description: string }>;
    quoteEyebrow: string;
    quoteText: string;
    quoteAuthor: string;
    journeyEyebrow: string;
    journeyTitle: string;
    journeySteps: Array<{ title: string; description: string }>;
    nutrilhaEyebrow: string;
    nutrilhaBadge: string;
    nutrilhaTitle: string;
    nutrilhaSlogan: string;
    nutrilhaIntro: string;
    nutrilhaForPatientsTitle: string;
    nutrilhaForPatientsBody: string;
    nutrilhaForNutrisTitle: string;
    nutrilhaForNutrisBody: string;
    nutrilhaCta: string;
    nutrilhaWhatsappMessage: string;
    faqEyebrow: string;
    faqTitle: string;
    faqItems: Array<{ question: string; answer: string }>;
    finalCtaEyebrow: string;
    finalCtaTitle: string;
    finalCtaBody: string;
    finalCtaEnroll: string;
    finalCtaWhatsapp: string;
    whatsappMessage: string;
  };
  plansSection: {
    eyebrow: string;
    title: string;
    subtitle: string;
    mostCompleteBadge: string;
    paymentHint: string;
    contractPrefix: string;
    seeForWhom: (name: string) => string;
    detailsEyebrow: string;
    forWhomTitle: (name: string) => string;
    includedLabel: string;
    wantPlan: (name: string) => string;
    planOverrides: Record<"start-nutri" | "lc30" | "lc60", PlanTranslation>;
  };
  about: {
    eyebrow: string;
    cofounderBadge: string;
    subtitle: string;
    bioPrefix: string;
    bioBold1: string;
    bioMid: string;
    bioBold2: string;
    bioSuffix: string;
    ctaStart: string;
    ctaLattes: string;
    credentialsLabel: string;
    diffEyebrow: string;
    diffTitle: string;
    diffP1Prefix: string;
    diffP1Bold: string;
    diffP1Suffix: string;
    diffP2Prefix: string;
    diffP2Bold: string;
    diffP2Suffix: string;
    stat1Sub: string;
    stat2Sub: string;
    stat3Sub: string;
    clinicalEyebrow: string;
    clinicalTitle: string;
    clinicalAreas: Array<{ number: string; title: string; description: string }>;
    scienceEyebrow: string;
    scienceTitle: string;
    scienceSubtitle: string;
    sciencePillars: Array<{ badge: string; title: string; description: string }>;
    timelineEyebrow: string;
    timelineTitle: string;
    timeline: Array<{
      period: string;
      title: string;
      institution: string;
      detail: string;
    }>;
    ctaLattesFull: string;
    nextEyebrow: string;
    nextTitle: string;
    nextBody: string;
    nextPlans: string;
    nextWhatsapp: string;
    whatsappMessage: string;
  };
  materials: {
    backHome: string;
    eyebrow: string;
    title: string;
    body: string;
    ctaPlans: string;
    freeBadge: string;
    freeTitle: string;
    freeBody: string;
    exclusiveBadge: string;
    exclusiveTitle: string;
    exclusiveBodyPrefix: string;
    exclusiveLinkLabel: string;
    exclusiveBodySuffix: string;
  };
  contact: {
    backHome: string;
    eyebrow: string;
    title: string;
    body: string;
    ctaWhatsapp: string;
    ctaEnroll: string;
    directChannelsEyebrow: string;
    directChannelsTitle: string;
    whatsappLabel: string;
    whatsappSub: string;
    emailLabel: string;
    emailSub: string;
    instagramLabel: string;
    instagramSub: string;
    linkedinLabel: string;
    linkedinSub: string;
    orcidLabel: string;
    orcidSub: string;
    lattesLabel: string;
    lattesSub: string;
    whatsappMessage: string;
  };
  enroll: {
    backHome: string;
    eyebrow: string;
    title: string;
    body: string;
    phaseTitle: string;
    phaseBody: string;
    lgpdNote: string;
    whatsappHelper: string;
    whatsappCta: string;
    whatsappMessage: string;
  };
  patient: {
    backHome: string;
    eyebrow: string;
    title: string;
    body: string;
    cards: Array<{ title: string; description: string }>;
  };
  admin: {
    backHome: string;
    badge: string;
    title: string;
    body: string;
  };
}

export const TRANSLATIONS: Record<Locale, SiteDictionary> = {
  "pt-BR": {
    nav: {
      brandSubtitle: "Nutricionista · CRN-7 20308",
      home: "Início",
      about: "Quem sou eu",
      plans: "Planos",
      materials: "Materiais",
      contact: "Contato",
      patientArea: "Área do Paciente",
      patientShort: "Paciente",
      enroll: "Inscrever-se",
      openMenu: "Abrir menu",
      closeMenu: "Fechar menu",
      languageAria: "Alternar idioma entre Português e Inglês",
    },
    footer: {
      subtitle: "Nutricionista · CRN-7 20308 · Doutora em Bioquímica (UEM)",
      about: "Quem sou eu",
      plans: "Planos",
      materials: "Materiais",
      enroll: "Inscrição",
      patientArea: "Área do Paciente",
      contact: "Contato",
      lgpd: "Seus dados pessoais e clínicos são sigilosos e tratados em conformidade com a LGPD, exclusivamente para a elaboração e acompanhamento do seu plano alimentar.",
      rights: "Dra. Letícia Cabeça · Todos os direitos reservados",
      adminPanel: "Painel Profissional",
    },
    home: {
      heroEyebrow: "Nutricionista clínica · CRN-7 20308",
      heroTitle:
        "Liberte-se das dietas restritivas e alcance resultados que cabem na sua rotina",
      heroSubtitlePrefix: "Unindo a base científica do ",
      heroSubtitleBold: "Doutorado em Bioquímica",
      heroSubtitleSuffix:
        " ao atendimento clínico humanizado, você aprende a se alimentar com equilíbrio, clareza e constância, sem terrorismo nutricional.",
      heroCta: "Conheça os planos",
      heroAboutLink: "Quem sou eu",
      heroTrust: ["Doutora em Bioquímica (UEM)", "100% online, em todo o Brasil", "Planos a partir de R$ 100", "Pix ou cartão"],
      heroBadgeSub: "Doutora em Bioquímica · UEM",
      objectivesEyebrow: "Objetivos",
      objectivesTitle:
        "Visualize seu futuro com um acompanhamento feito para você",
      objectives: [
        "Construir uma relação leve com a comida, sem culpa e sem listas intermináveis de proibições.",
        "Alcançar emagrecimento ou hipertrofia de forma consistente, respeitando o seu metabolismo.",
        "Ter mais energia, disposição e clareza nos exames através de investigação clínica real.",
        "Ter autonomia no dia a dia com um plano alimentar prático e lista de substituições no celular.",
      ],
      approachEyebrow: "Nossa abordagem",
      approachTitle: "Por que o meu método une Bioquímica e vida real?",
      approachP1:
        "A maioria das dietas falha não por falta de força de vontade, mas porque foram desenhadas ignorando o seu metabolismo, os seus horários e o que você realmente gosta de comer.",
      approachP2Prefix: "Como ",
      approachP2Bold:
        "Nutricionista Clínica (CRN-7 20308) e Doutora em Bioquímica pela UEM",
      approachP2Suffix:
        ", investigo como nutrientes, compostos bioativos, exames e hábitos interagem no seu corpo, traduzindo essa ciência densa em orientações simples de aplicar.",
      approachP3Prefix: "Seja no ",
      approachP3Mid: " ou no acompanhamento por videochamada (",
      approachP3Suffix:
        "), você recebe seu plano individualizado com substituições no app DietSystem para evoluir com segurança e constância.",
      approachCta: "Conheça minha trajetória e Lattes",
      resultsEyebrow: "Resultados",
      resultsTitle:
        "Com o meu acompanhamento, essas serão algumas possibilidades",
      results: [
        {
          title: "Emagrecimento sustentável",
          description:
            "Estratégia pensada para perda de gordura com saciedade, preservação muscular e manutenção no longo prazo.",
        },
        {
          title: "Hipertrofia e composição corporal",
          description:
            "Ajuste energético e proteico calculado para sua rotina de treinos, performance e recuperação real.",
        },
        {
          title: "Saúde da Mulher",
          description:
            "Cuidado nutricional atento às fases hormonais, sintomas clínicos, intestino, sono e bem-estar feminino.",
        },
        {
          title: "Autonomia e constância",
          description:
            "Você aprende a fazer boas escolhas fora de casa, no mercado e em viagens, sem depender de radicalismos.",
        },
      ],
      advantagesEyebrow: "Vantagens",
      advantagesTitle: "O que você receberá no meu acompanhamento",
      advantagesSubtitle:
        "Estrutura clínica completa para tirar a nutrição do papel e transformá-la em rotina leve.",
      advantagesCta: "Começar agora",
      advantages: [
        {
          number: "1",
          title: "Investigação clínica e bioquímica",
          description:
            "Avaliação individualizada da sua rotina, sintomas, exames laboratoriais e histórico alimentar com base científica sólida.",
        },
        {
          number: "2",
          title: "Plano flexível no app DietSystem",
          description:
            "Cardápio estruturado para o seu gosto e orçamento, com lista completa de substituições sempre à mão no celular.",
        },
        {
          number: "3",
          title: "Suporte contínuo via WhatsApp",
          description:
            "Nos planos LC30 (30 dias) e LC60 (60 dias), você tem canal direto para tirar dúvidas e ajustar a rota na prática.",
        },
        {
          number: "4",
          title: "Materiais e guias exclusivos",
          description:
            "Acesso a guias de avaliação física por fotos/medidas, materiais de apoio e conteúdos práticos para facilitar sua semana.",
        },
      ],
      quoteEyebrow: "Compromisso clínico",
      quoteText:
        "“Ciência aplicada com empatia: o melhor plano alimentar é aquele que respeita a sua bioquímica e cabe na sua vida real.”",
      quoteAuthor: "Dra. Letícia Cabeça · CRN-7 20308",
      journeyEyebrow: "Sua jornada",
      journeyTitle: "Como funciona do primeiro clique ao seu plano",
      journeySteps: [
        {
          title: "Inscrição online e cupom",
          description:
            "Escolha entre Start Nutri, LC30 ou LC60, preencha seu cadastro com segurança LGPD, aplique seu cupom (se tiver) e conclua via Pix ou cartão.",
        },
        {
          title: "Questionário clínico detalhado",
          description:
            "Você responde à anamnese sobre sua rotina, preferências, treinos e objetivos para que cada detalhe seja considerado.",
        },
        {
          title: "Elaboração ou videochamada",
          description:
            "No Start Nutri, elaboro seu plano em até 5 dias úteis. No LC30 e LC60, realizamos a consulta ao vivo (50–60 min) por videochamada.",
        },
        {
          title: "Plano no DietSystem + evolução",
          description:
            "Seu plano, lista de substituições e materiais ficam liberados no app DietSystem (em até 48h após a consulta no LC30/LC60) com acompanhamento.",
        },
      ],
      nutrilhaEyebrow: "Inovação · Ecossistema",
      nutrilhaBadge: "Em breve · Cofundadora",
      nutrilhaTitle: "Nutrilha: o próximo passo do acompanhamento nutricional",
      nutrilhaSlogan: "“Cada refeição, um passo.”",
      nutrilhaIntro:
        "Além do atendimento clínico (hoje entregue pelo app DietSystem), sou cofundadora da Nutrilha, uma plataforma tecnológica em desenvolvimento para transformar a constância diária entre nutricionistas e pacientes.",
      nutrilhaForPatientsTitle: "Para meus pacientes",
      nutrilhaForPatientsBody:
        "Em breve, você terá uma experiência ainda mais próxima: plano alimentar, check-ins diários, evolução contínua e acompanhamento centralizado em um só app multiplataforma.",
      nutrilhaForNutrisTitle: "Para nutricionistas",
      nutrilhaForNutrisBody:
        "Criada a partir da rotina clínica real para colegas nutricionistas administrarem pacientes, dietas, engajamento e evolução com tecnologia segura e intuitiva.",
      nutrilhaCta: "Quero conhecer a Nutrilha",
      nutrilhaWhatsappMessage:
        "Olá, Dra. Letícia! Vi no site sobre a plataforma Nutrilha e gostaria de saber mais novidades quando lançar.",
      faqEyebrow: "FAQ",
      faqTitle: "Perguntas Frequentes",
      faqItems: [
        {
          question: "Qual a diferença entre o Start Nutri, o LC30 e o LC60?",
          answer:
            "O Start Nutri (R$ 100) é uma consultoria 100% assíncrona (sem videochamada): você responde ao questionário detalhado e recebe seu plano individualizado com substituições no app DietSystem em até 5 dias úteis. O LC30 (R$ 200) inclui 1 consulta online ao vivo por videochamada, plano em até 48h e suporte via WhatsApp por 30 dias. Já o LC60 (R$ 360) é o acompanhamento bimestral completo com 2 consultas (inicial + reavaliação após 30 dias), atualização do plano e suporte via WhatsApp durante todos os 60 dias.",
        },
        {
          question:
            "Como funciona a entrega do plano no aplicativo DietSystem?",
          answer:
            "Assim que o plano alimentar fica pronto, você recebe seu acesso individual ao aplicativo DietSystem. Lá ficam organizadas todas as refeições, opções equivalentes na lista de substituições, orientações práticas e materiais complementares para consultar no celular quando precisar.",
        },
        {
          question:
            "Quais formas de pagamento são aceitas e como uso cupom de desconto?",
          answer:
            "O pagamento é processado com segurança pelo Asaas via Pix ou cartão de crédito. Se você possui um cupom de parceria ou campanha, basta inseri-lo no formulário de inscrição para o desconto ser aplicado automaticamente antes do pagamento.",
        },
        {
          question:
            "Preciso já ter exames de sangue prontos antes de contratar?",
          answer:
            "Não é obrigatório ter exames recentes para iniciar. Caso você já possua exames dos últimos meses, poderá enviá-los para análise clínica; se necessário, conversaremos sobre quais marcadores fazem sentido acompanhar no seu caso.",
        },
        {
          question:
            "O atendimento online funciona para quem mora em qualquer cidade ou fora do Brasil?",
          answer:
            "Sim! Todos os formatos (Start Nutri, LC30 e LC60) são 100% online e estruturados para atender pacientes em qualquer cidade do Brasil ou no exterior, com guia de medidas/fotos e acesso digital completo.",
        },
      ],
      finalCtaEyebrow: "Vamos começar?",
      finalCtaTitle: "Transforme sua relação com a alimentação ainda hoje",
      finalCtaBody:
        "Preencha o formulário inicial para escolher o seu plano (com cupom de desconto, se tiver) ou fale diretamente comigo pelo WhatsApp Business para tirar qualquer dúvida antes de agendar.",
      finalCtaEnroll: "Preencher inscrição",
      finalCtaWhatsapp: "Falar pelo WhatsApp",
      whatsappMessage:
        "Olá, Dra. Letícia! Vim pelo site e gostaria de tirar uma dúvida sobre o acompanhamento nutricional.",
    },
    plansSection: {
      eyebrow: "Planos e acompanhamento",
      title: "Escolha o formato ideal para o seu momento",
      subtitle:
        "Do planejamento alimentar assíncrono ao acompanhamento bimestral por videochamada. Todos entregues no app DietSystem e compatíveis com cupons de desconto.",
      mostCompleteBadge: "Mais completo",
      paymentHint: "Pix ou cartão",
      contractPrefix: "Contratar",
      seeForWhom: (name) => `Ver para quem é o ${name} ↓`,
      detailsEyebrow: "Detalhes do formato",
      forWhomTitle: (name) => `Para quem é o ${name}?`,
      includedLabel: "O que está incluído",
      wantPlan: (name) => `Quero o ${name}`,
      planOverrides: {
        "start-nutri": {
          badge: "Consultoria Nutricional",
          subtitle: "SEM VIDEOCHAMADA",
          shortDescription:
            "Serviço de planejamento alimentar 100% online e assíncrono (sem videochamada), indicado para quem busca organização nutricional prática com base na sua rotina e objetivos.",
          deliverySlaText:
            "Entrega: até 5 dias úteis após o preenchimento do questionário",
          highlights: [
            "Planejamento alimentar individualizado",
            "Lista de substituições e materiais de apoio no app DietSystem",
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
                "Quem prefere responder a um questionário detalhado e acompanhar tudo pelo app DietSystem.",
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
            "Acesso ao plano e materiais de apoio pelo aplicativo DietSystem",
            "Prazo de entrega: até 5 dias úteis após o preenchimento completo do formulário",
          ],
        },
        lc30: {
          badge: "Acompanhamento Mensal",
          subtitle: "1 CONSULTA",
          shortDescription:
            "Atendimento nutricional individualizado por videochamada (duração média de 50 a 60 minutos) com foco em investigação clínica, ajuste de hábitos e estratégia nutricional personalizada.",
          deliverySlaText:
            "Plano no app DietSystem em até 48h após a consulta",
          highlights: [
            "Atendimento por videochamada com foco em investigação clínica",
            "Ajuste de hábitos e estratégia personalizada",
            "Plano no app DietSystem em até 48h após a consulta",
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
                "Quem deseja receber o plano alimentar no app DietSystem em até 48h após a consulta, com clareza para aplicar na rotina.",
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
            "Plano alimentar individualizado liberado no aplicativo DietSystem em até 48h após a consulta",
            "Materiais complementares e suporte via WhatsApp por 30 dias para dúvidas sobre o plano",
          ],
        },
        lc60: {
          badge: "Acompanhamento Bimestral",
          subtitle: "2 CONSULTAS",
          shortDescription:
            "Programa de acompanhamento contínuo com duração de 60 dias, voltado para evolução consistente, ajustes periódicos de estratégia e suporte próximo na adesão ao plano.",
          deliverySlaText:
            "Plano no app DietSystem em até 48h após cada consulta",
          highlights: [
            "Atendimento por videochamada com foco em investigação clínica",
            "Ajuste de hábitos e estratégia personalizada",
            "Plano no app DietSystem em até 48h após a consulta",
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
                "Quem quer construir mudanças reais e duradouras, com plano no app DietSystem em até 48h e ajustes ao longo do percurso.",
            },
          ],
          includedItems: [
            "2 consultas online ao vivo (consulta inicial + reavaliação e ajuste de rota após 30 dias)",
            "Avaliação evolutiva por fotos e medidas no aplicativo (30 e 60 dias)",
            "Uma atualização do plano alimentar e lista de substituições após 30 dias, conforme sua resposta metabólica e rotina",
            "Suporte direto via WhatsApp durante todo o período de 60 dias para dúvidas e ajustes pontuais",
          ],
        },
      },
    },
    about: {
      eyebrow: "Quem sou eu",
      cofounderBadge: "Cofundadora da Nutrilha",
      subtitle:
        "Cynthia Letícia Serra Cabeça · CRN-7 20308 · Doutora em Bioquímica",
      bioPrefix: "Minha missão é construir uma ponte segura entre a ",
      bioBold1: "ciência profunda da bioquímica",
      bioMid: " e a ",
      bioBold2: "vida real no seu prato",
      bioSuffix:
        ". Acredito em uma nutrição acolhedora, baseada em evidências e totalmente adaptada à sua rotina, sem dietas restritivas extremas e sem terrorismo nutricional.",
      ctaStart: "Iniciar acompanhamento",
      ctaLattes: "Currículo Lattes",
      credentialsLabel: "Perfis científicos e profissionais",
      diffEyebrow: "Diferencial clínico",
      diffTitle:
        "O que muda quando sua nutricionista também é pesquisadora em Bioquímica?",
      diffP1Prefix:
        "A nutrição moderna é cercada por excesso de informação, promessas milagrosas e listas intermináveis de alimentos “proibidos”. Minha formação como ",
      diffP1Bold: "Mestre e Doutora em Bioquímica pela UEM",
      diffP1Suffix:
        " me permite olhar além da superfície: analisar o metabolismo, a absorção real de nutrientes, a resposta glicêmica e os exames bioquímicos com rigor científico.",
      diffP2Prefix:
        "Mas a ciência só transforma vidas quando cabe na sua rotina. Por isso, cada plano alimentar, entregue de forma organizada no app ",
      diffP2Bold: "DietSystem",
      diffP2Suffix:
        " com lista de substituições e materiais de apoio, é pensado para gerar constância, prazer em comer bem e resultados sustentáveis.",
      stat1Sub: "Registro 20308",
      stat2Sub: "Mestrado & Doutorado",
      stat3Sub: "Evidência clínica",
      clinicalEyebrow: "Atendimento individualizado",
      clinicalTitle: "Principais frentes do meu trabalho clínico",
      clinicalAreas: [
        {
          number: "1",
          title: "Emagrecimento Sustentável",
          description:
            "Estratégias com base metabólica real para perda de gordura com saciedade, preservação de massa muscular e liberdade alimentar, longe do efeito sanfona.",
        },
        {
          number: "2",
          title: "Hipertrofia e Composição Corporal",
          description:
            "Planejamento energético e proteico calculado para ganho de massa magra, performance nos treinos e recuperação adequada à sua rotina.",
        },
        {
          number: "3",
          title: "Saúde da Mulher",
          description:
            "Conduta nutricional sensível às particularidades hormonais, energia, qualidade de sono, intestino e bem-estar em cada fase da vida feminina.",
        },
        {
          number: "4",
          title: "Investigação Clínica e Metabolismo",
          description:
            "Escuta aprofundada, leitura criteriosa de exames e acompanhamento de sintomas para ajustar hábitos com precisão científica e aplicabilidade diária.",
        },
      ],
      scienceEyebrow: "Produção científica · Lattes & ORCID",
      scienceTitle: "Pesquisa que fortalece cada orientação nutricional",
      scienceSubtitle:
        "Ao longo do Mestrado e Doutorado na Universidade Estadual de Maringá (UEM), desenvolvi estudos publicados em revistas científicas internacionais diretamente ligados à ciência dos alimentos e ao metabolismo humano:",
      sciencePillars: [
        {
          badge: "NEPRON · UEM",
          title: "Compostos Bioativos e Antioxidantes",
          description:
            "Pesquisa aprofundada na caracterização de polifenóis, flavonoides e frações bioativas vegetais (como Stevia rebaudiana e erva-mate), entendendo na prática como alimentos funcionais modulam o estresse oxidativo e a saúde metabólica.",
        },
        {
          badge: "Metabolismo Glicêmico",
          title: "Controle Glicêmico e Adoçantes Naturais",
          description:
            "Investigações científicas sobre atividade antidiabética de extratos naturais e substituição inteligente de açúcares adicionados, trazendo clareza baseada em evidências, sem terrorismo nutricional.",
        },
        {
          badge: "PubMed · ORCID",
          title: "Bioacessibilidade e Suplementação",
          description:
            "Estudos publicados em periódicos científicos internacionais sobre microencapsulação, estabilidade durante a digestão (bioacessibilidade) e fortificação de proteínas (whey protein), garantindo prescrição criteriosa.",
        },
      ],
      timelineEyebrow: "Formação e trajetória",
      timelineTitle: "Caminho acadêmico e clínico",
      timeline: [
        {
          period: "Empreendedorismo & Inovação",
          title: "Cofundadora · Nutrilha",
          institution: "Plataforma de Acompanhamento Nutricional (Em breve)",
          detail:
            "Cocriação de uma plataforma tecnológica multiplataforma voltada para nutricionistas e pacientes, unindo rigor clínico, engajamento diário e gestão inteligente de planos alimentares.",
        },
        {
          period: "Atuação Clínica Atual",
          title: "Nutricionista Clínica Online · CRN-7 20308",
          institution: "Consultório Digital · DietSystem",
          detail:
            "Atendimentos individualizados (Start Nutri, LC30 e LC60) com foco em emagrecimento, hipertrofia, saúde da mulher e produção de materiais educativos práticos.",
        },
        {
          period: "Pós-Graduação Stricto Sensu",
          title: "Doutorado em Bioquímica",
          institution: "Universidade Estadual de Maringá (UEM) · NEPRON",
          detail:
            "Pesquisa avançada em bioquímica de alimentos, compostos bioativos antioxidantes, bioacessibilidade digestiva e aplicações em alimentos funcionais e proteínas.",
        },
        {
          period: "Concluído em 2022",
          title: "Mestrado em Bioquímica",
          institution: "Universidade Estadual de Maringá (UEM) · PGB",
          detail:
            "Dissertação voltada à caracterização e propriedades funcionais (antioxidantes e antidiabéticas) de frações bioativas vegetais de interesse nutricional.",
        },
        {
          period: "Formação Científica Base",
          title: "Licenciatura em Ciências Biológicas",
          institution: "Instituto Federal do Pará (IFPA) · Campus Belém",
          detail:
            "Sólida base em biologia celular, fisiologia humana e didática, fundamento que torna as orientações clínicas claras e fáceis de entender.",
        },
      ],
      ctaLattesFull: "Consultar Currículo Lattes completo no CNPq",
      nextEyebrow: "Próximo passo",
      nextTitle:
        "Pronta(o) para construir sua estratégia nutricional com ciência e leveza?",
      nextBody:
        "Conheça os formatos de atendimento (Start Nutri, LC30 e LC60) ou envie uma mensagem no WhatsApp Business para escolhermos juntas(os) o melhor caminho.",
      nextPlans: "Ver planos e valores",
      nextWhatsapp: "Falar pelo WhatsApp",
      whatsappMessage:
        "Olá, Dra. Letícia! Li sua trajetória na aba Quem Sou Eu e gostaria de saber qual plano é melhor para o meu objetivo.",
    },
    materials: {
      backHome: "Voltar para a página inicial",
      eyebrow: "Central de conteúdo",
      title: "Materiais e Guias Nutricionais",
      body: "Guias práticos e e-books preparados pela Dra. Letícia Cabeça para facilitar suas compras, organização semanal e escolhas alimentares no dia a dia, com materiais gratuitos e conteúdos exclusivos para pacientes.",
      ctaPlans: "Conhecer os planos",
      freeBadge: "Materiais Gratuitos · Em breve",
      freeTitle: "Download imediato com cadastro rápido",
      freeBody:
        "Em breve você poderá baixar guias gratuitos em PDF aqui: basta informar nome, e-mail e WhatsApp para receber o download na hora.",
      exclusiveBadge: "Exclusivo para Pacientes",
      exclusiveTitle: "Guias de avaliação física e apoio clínico",
      exclusiveBodyPrefix:
        "Pacientes dos planos Start Nutri, LC30 e LC60 têm acesso liberado na ",
      exclusiveLinkLabel: "Área do Paciente",
      exclusiveBodySuffix: " e também no aplicativo DietSystem.",
    },
    contact: {
      backHome: "Voltar para a página inicial",
      eyebrow: "Atendimento e dúvidas",
      title: "Fale com a Dra. Letícia",
      body: "Tem alguma dúvida antes de escolher entre o Start Nutri, LC30 ou LC60? Você pode falar diretamente pelo WhatsApp Business, enviar um e-mail ou acompanhar meus conteúdos e publicações científicas.",
      ctaWhatsapp: "Abrir WhatsApp Business",
      ctaEnroll: "Ir para inscrição",
      directChannelsEyebrow: "Canais oficiais",
      directChannelsTitle: "Onde me encontrar",
      whatsappLabel: "WhatsApp Business",
      whatsappSub: "Atendimento e dúvidas sobre planos",
      emailLabel: "E-mail profissional",
      emailSub: "Contato direto e parcerias",
      instagramLabel: "Instagram",
      instagramSub: "Conteúdo diário de nutrição baseada em ciência",
      linkedinLabel: "LinkedIn",
      linkedinSub: "Trajetória profissional e conexões",
      orcidLabel: "ORCID",
      orcidSub: "Publicações científicas internacionais",
      lattesLabel: "Currículo Lattes",
      lattesSub: "Formação acadêmica completa (CNPq)",
      whatsappMessage:
        "Olá, Dra. Letícia! Vim pelo site e gostaria de tirar uma dúvida sobre os planos nutricionais.",
    },
    enroll: {
      backHome: "Voltar para a página inicial",
      eyebrow: "Inscrição online",
      title: "Formulário de Cadastro",
      body: "Preencha seus dados pessoais, escolha o plano, aplique seu cupom de desconto (se tiver) e finalize o pagamento com segurança via Asaas.",
      phaseTitle: "Inscrição online em breve",
      phaseBody:
        "Em breve você poderá fazer toda a inscrição por aqui: preencher seus dados, aplicar cupom de desconto e pagar via Pix ou cartão. Enquanto isso, a inscrição é feita pelo WhatsApp.",
      lgpdNote:
        "Dados sigilosos tratados em conformidade com a LGPD, usados exclusivamente para elaboração do seu plano alimentar.",
      whatsappHelper: "Prefere iniciar sua inscrição agora mesmo pelo WhatsApp?",
      whatsappCta: "Falar no WhatsApp Business",
      whatsappMessage:
        "Olá, Dra. Letícia! Quero fazer minha inscrição em um dos planos de acompanhamento nutricional.",
    },
    patient: {
      backHome: "Voltar para a página inicial",
      eyebrow: "Portal do Paciente",
      title: "Área do Paciente",
      body: "Em breve, um espaço com login próprio para você acompanhar todo o seu processo nutricional em um só lugar:",
      cards: [
        {
          title: "Questionário de Saúde",
          description:
            "Preenchimento por etapas com salvamento automático e contador de entrega (5 dias úteis no Start Nutri).",
        },
        {
          title: "Consultas Online",
          description:
            "Agendamento online com link do Google Meet para 1 consulta (LC30) ou 2 consultas (LC60).",
        },
        {
          title: "Materiais & Status",
          description:
            "Linha do tempo do plano até a liberação no DietSystem + downloads exclusivos.",
        },
      ],
    },
    admin: {
      backHome: "Voltar para a página inicial",
      badge: "Acesso restrito",
      title: "Painel Profissional · Dra. Letícia",
      body: "Área exclusiva da Dra. Letícia para gestão de pacientes, consultas e materiais. Se você é paciente, use a Área do Paciente.",
    },
  },

  "en-US": {
    nav: {
      brandSubtitle: "Clinical Dietitian · CRN-7 20308",
      home: "Home",
      about: "About Me",
      plans: "Plans",
      materials: "Resources",
      contact: "Contact",
      patientArea: "Patient Portal",
      patientShort: "Portal",
      enroll: "Get Started",
      openMenu: "Open menu",
      closeMenu: "Close menu",
      languageAria: "Switch language between Portuguese and English",
    },
    footer: {
      subtitle:
        "Clinical Dietitian · CRN-7 20308 · PhD in Biochemistry (UEM, Brazil)",
      about: "About Me",
      plans: "Plans",
      materials: "Resources",
      enroll: "Enroll",
      patientArea: "Patient Portal",
      contact: "Contact",
      lgpd: "Your personal and clinical data are strictly confidential and processed under Brazilian LGPD privacy regulations, exclusively for building and monitoring your nutrition plan.",
      rights: "Dr. Letícia Cabeça · All rights reserved",
      adminPanel: "Admin Panel",
    },
    home: {
      heroEyebrow: "Clinical Dietitian · CRN-7 20308",
      heroTitle:
        "Break free from restrictive diets and achieve results that fit your real life",
      heroSubtitlePrefix: "Combining the scientific rigor of a ",
      heroSubtitleBold: "PhD in Biochemistry",
      heroSubtitleSuffix:
        " with compassionate clinical care, you will learn to eat with balance, clarity, and consistency, free from food guilt or fear-mongering.",
      heroCta: "Explore plans",
      heroAboutLink: "About me",
      heroTrust: ["PhD in Biochemistry (UEM)", "100% online, worldwide", "Plans from R$ 100", "Pix or credit card"],
      heroBadgeSub: "PhD in Biochemistry · UEM",
      objectivesEyebrow: "Goals",
      objectivesTitle:
        "Picture your future with personalized, evidence-based nutrition",
      objectives: [
        "Build a peaceful relationship with food, free from guilt and endless lists of forbidden items.",
        "Achieve sustainable fat loss or muscle gain by respecting your unique metabolism.",
        "Gain steady energy, vitality, and clearer lab biomarkers through thorough clinical investigation.",
        "Enjoy daily autonomy with a practical meal plan and food-swap lists right on your phone.",
      ],
      approachEyebrow: "Our approach",
      approachTitle: "Why does my method bridge Biochemistry and real life?",
      approachP1:
        "Most diets fail not because of a lack of willpower, but because they ignore your metabolism, your schedule, and the foods you genuinely enjoy.",
      approachP2Prefix: "As a ",
      approachP2Bold:
        "Clinical Dietitian (CRN-7 20308) with a PhD in Biochemistry (UEM)",
      approachP2Suffix:
        ", I examine how nutrients, bioactive compounds, blood work, and lifestyle habits interact in your body, turning complex science into simple everyday guidance.",
      approachP3Prefix: "Whether through ",
      approachP3Mid: " or live video-call care (",
      approachP3Suffix:
        "), your individualized plan and swap lists are delivered inside the DietSystem app so you can progress consistently.",
      approachCta: "Explore my academic background",
      resultsEyebrow: "Outcomes",
      resultsTitle:
        "With structured clinical support, here is what becomes possible",
      results: [
        {
          title: "Sustainable fat loss",
          description:
            "Designed for fat reduction with real satiety, lean mass preservation, and long-term maintenance.",
        },
        {
          title: "Hypertrophy & body composition",
          description:
            "Targeted energy and protein planning aligned with your training routine, performance, and recovery.",
        },
        {
          title: "Women’s health",
          description:
            "Nutrition tailored to hormonal phases, clinical symptoms, gut health, sleep quality, and female vitality.",
        },
        {
          title: "Autonomy & consistency",
          description:
            "Learn how to make confident choices dining out, grocery shopping, and traveling, without extremes.",
        },
      ],
      advantagesEyebrow: "Benefits",
      advantagesTitle: "What you receive in my nutritional care",
      advantagesSubtitle:
        "A complete clinical framework designed to turn evidence-based nutrition into a sustainable habit.",
      advantagesCta: "Get started",
      advantages: [
        {
          number: "1",
          title: "Clinical & biochemical assessment",
          description:
            "Individualized review of your daily routine, symptoms, lab markers, and eating history grounded in science.",
        },
        {
          number: "2",
          title: "Flexible plan on DietSystem",
          description:
            "A meal plan tailored to your tastes and budget, complete with practical substitution lists on your phone.",
        },
        {
          number: "3",
          title: "Direct WhatsApp follow-up",
          description:
            "With LC30 (30 days) and LC60 (60 days), you have direct support to ask questions and fine-tune along the way.",
        },
        {
          number: "4",
          title: "Exclusive guides & resources",
          description:
            "Access to photo/measurement tracking guides, supporting materials, and practical tools for your week.",
        },
      ],
      quoteEyebrow: "Clinical commitment",
      quoteText:
        "“Science applied with empathy: the best nutrition plan respects your biochemistry and truly fits your everyday life.”",
      quoteAuthor: "Dr. Letícia Cabeça · CRN-7 20308",
      journeyEyebrow: "Your journey",
      journeyTitle: "How it works from enrollment to your meal plan",
      journeySteps: [
        {
          title: "Online registration & coupons",
          description:
            "Choose between Start Nutri, LC30, or LC60, complete your secure LGPD registration, apply any promo code, and check out via Asaas.",
        },
        {
          title: "Detailed clinical questionnaire",
          description:
            "Complete an in-depth health, routine, food-preference, and workout assessment so every detail is accounted for.",
        },
        {
          title: "Async design or live video call",
          description:
            "In Start Nutri, your plan is crafted within 5 business days. In LC30 and LC60, we meet live on a 50–60 minute video consultation.",
        },
        {
          title: "DietSystem delivery & progress",
          description:
            "Your meal plan, substitution lists, and materials are released in the DietSystem app (within 48h after LC30/LC60 calls) with ongoing support.",
        },
      ],
      nutrilhaEyebrow: "Innovation · Ecosystem",
      nutrilhaBadge: "Coming soon · Co-founder",
      nutrilhaTitle: "Nutrilha: the next chapter of nutritional care",
      nutrilhaSlogan: "“Every meal, a step forward.”",
      nutrilhaIntro:
        "Alongside my clinical practice (currently delivered through the DietSystem app), I am the Co-founder of Nutrilha, an upcoming cross-platform nutrition ecosystem built to elevate daily consistency between dietitians and clients.",
      nutrilhaForPatientsTitle: "For my clients",
      nutrilhaForPatientsBody:
        "Soon, you will enjoy an even closer experience: individualized meal plans, daily check-ins, progress tracking, and streamlined care in one unified app.",
      nutrilhaForNutrisTitle: "For fellow nutritionists",
      nutrilhaForNutrisBody:
        "Designed from real clinical workflow so nutritionists can manage clients, meal plans, adherence, and long-term evolution with modern, reliable technology.",
      nutrilhaCta: "Learn more about Nutrilha",
      nutrilhaWhatsappMessage:
        "Hello Dr. Letícia! I saw Nutrilha on your website and would love to hear updates when it launches.",
      faqEyebrow: "FAQ",
      faqTitle: "Frequently Asked Questions",
      faqItems: [
        {
          question: "What is the difference between Start Nutri, LC30, and LC60?",
          answer:
            "Start Nutri (R$ 100) is a 100% asynchronous nutrition consulting plan (no video call): you fill out a detailed questionnaire and receive your individualized plan with swap lists in the DietSystem app within 5 business days. LC30 (R$ 200) includes 1 live online video consultation, plan delivery within 48h, and 30 days of WhatsApp support. LC60 (R$ 360) is our complete 60-day bimonthly program with 2 live consultations (initial + 30-day review), a full plan update, and 60 days of direct WhatsApp support.",
        },
        {
          question: "How is my nutrition plan delivered in the DietSystem app?",
          answer:
            "Once ready, you receive personal login credentials for the DietSystem mobile app, where all meals, equivalent food swaps, clinical notes, and supporting guides stay organized and easy to check anytime.",
        },
        {
          question: "How do payments and discount coupons work?",
          answer:
            "Payments are billed in Brazilian Reais (BRL) via Asaas (Pix or credit card). If you have a partner or campaign coupon code, simply enter it during registration to apply the discount automatically.",
        },
        {
          question: "Do I need recent blood work before starting?",
          answer:
            "Recent lab tests are not mandatory to begin. If you already have exams from the past few months, you can share them for clinical analysis; otherwise, we can discuss helpful markers tailored to your case.",
        },
        {
          question: "Can international clients outside Brazil enroll?",
          answer:
            "Yes! Start Nutri, LC30, and LC60 are 100% online and structured for clients anywhere in Brazil or abroad, with digital photo/measurement guides and full remote follow-up. Reach out on WhatsApp Business to coordinate time zones.",
        },
      ],
      finalCtaEyebrow: "Ready to begin?",
      finalCtaTitle: "Transform your relationship with food starting today",
      finalCtaBody:
        "Complete the registration form to select your plan (with any coupon code) or message me directly on WhatsApp Business with any questions before booking.",
      finalCtaEnroll: "Start registration",
      finalCtaWhatsapp: "Chat on WhatsApp",
      whatsappMessage:
        "Hello Dr. Letícia! I visited your website and would like to ask a question about your online nutrition plans.",
    },
    plansSection: {
      eyebrow: "Plans & care options",
      title: "Choose the format that fits your current stage",
      subtitle:
        "From asynchronous meal planning to bimonthly live video consultations. All plans are delivered in the DietSystem app (prices in BRL, eligible for promo codes).",
      mostCompleteBadge: "Most complete",
      paymentHint: "Billed in BRL",
      contractPrefix: "Choose",
      seeForWhom: (name) => `See who ${name} is for ↓`,
      detailsEyebrow: "Format details",
      forWhomTitle: (name) => `Who is ${name} designed for?`,
      includedLabel: "What is included",
      wantPlan: (name) => `Select ${name}`,
      planOverrides: {
        "start-nutri": {
          badge: "Async Nutrition Consulting",
          subtitle: "NO VIDEO CALL",
          shortDescription:
            "100% online asynchronous meal-planning service (no live video call), ideal for those seeking practical nutritional organization tailored to their routine and goals.",
          deliverySlaText:
            "Delivery: up to 5 business days after completing the questionnaire",
          highlights: [
            "Individualized nutrition plan",
            "Food-swap lists & support materials in the DietSystem app",
            "Delivery within 5 business days after completing the questionnaire",
          ],
          audiencePoints: [
            {
              title: "Busy schedule",
              description:
                "Those who need practical meal structure without fitting a live consultation into their calendar.",
            },
            {
              title: "First step",
              description:
                "Those looking to start a guided nutritional change with an accessible investment.",
            },
            {
              title: "Daily autonomy",
              description:
                "Those who prefer filling out an in-depth questionnaire and tracking everything in the DietSystem app.",
            },
            {
              title: "Confident food choices",
              description:
                "Those who want a structured plan with clear substitution lists so there is no guesswork at mealtime.",
            },
          ],
          includedItems: [
            "Full review of a detailed questionnaire (routine, preferences, clinical history, and workouts)",
            "Individualized meal plan calculation with comprehensive substitution list",
            "Access to your plan and supporting guides in the DietSystem app",
            "Turnaround: up to 5 business days after full questionnaire submission",
          ],
        },
        lc30: {
          badge: "Monthly Care",
          subtitle: "1 CONSULTATION",
          shortDescription:
            "Individualized live video consultation (50–60 minutes) focused on clinical investigation, habit coaching, and personalized nutritional strategy.",
          deliverySlaText:
            "Plan delivered in the DietSystem app within 48h after consultation",
          highlights: [
            "Live video consultation focused on clinical investigation",
            "Habit adjustment & personalized strategy",
            "Plan in the DietSystem app within 48h after consultation",
            "Supporting guides & 30 days of WhatsApp support",
          ],
          audiencePoints: [
            {
              title: "Clinical investigation",
              description:
                "Those seeking an in-depth live evaluation with attentive listening and a tailored clinical strategy.",
            },
            {
              title: "Close follow-up",
              description:
                "Those who want to adjust habits over 30 days with direct WhatsApp support for daily questions.",
            },
            {
              title: "Structured & practical plan",
              description:
                "Those who want their meal plan delivered in DietSystem within 48h with clarity for everyday execution.",
            },
            {
              title: "Steady progress",
              description:
                "Those looking for a full month of guidance to build consistency and safely test adjustments.",
            },
          ],
          includedItems: [
            "Pre-consultation clinical questionnaire + photo/measurement self-assessment guide",
            "Live online consultation (50–60 min) for thorough anamnesis and goal setting",
            "Individualized meal plan released in DietSystem within 48h after the call",
            "Complementary resources + 30 days of WhatsApp support for plan questions",
          ],
        },
        lc60: {
          badge: "Bimonthly Care",
          subtitle: "2 CONSULTATIONS",
          shortDescription:
            "Continuous 60-day nutrition program focused on consistent evolution, periodic strategy refinements, and close support for long-term adherence.",
          deliverySlaText:
            "Plan in DietSystem within 48h after each consultation",
          highlights: [
            "Live video consultations focused on clinical investigation",
            "Habit adjustment & personalized strategy",
            "Plan in the DietSystem app within 48h after consultation",
            "Supporting guides & 60 days of WhatsApp support",
          ],
          audiencePoints: [
            {
              title: "Time for real refinement",
              description:
                "Those seeking bimonthly care with two live consultations to evaluate progress and calmly fine-tune the strategy.",
            },
            {
              title: "Deep clinical investigation",
              description:
                "Those who benefit from tracking lab exams, symptoms, and daily habits across a 60-day window.",
            },
            {
              title: "Continuous 60-day support",
              description:
                "Those who value direct WhatsApp access for two full months to stay consistent and resolve questions quickly.",
            },
            {
              title: "Lasting transformation",
              description:
                "Those committed to sustainable results with DietSystem delivery in 48h and a 30-day plan update.",
            },
          ],
          includedItems: [
            "2 live online consultations (initial assessment + 30-day follow-up and strategy adjustment)",
            "Progress tracking via photos and measurements in the app (at 30 and 60 days)",
            "1 full meal-plan and food-swap update at day 30 tailored to your metabolic response",
            "Direct WhatsApp support throughout the entire 60-day period",
          ],
        },
      },
    },
    about: {
      eyebrow: "About me",
      cofounderBadge: "Co-founder of Nutrilha",
      subtitle:
        "Cynthia Letícia Serra Cabeça · CRN-7 20308 · PhD in Biochemistry",
      bioPrefix: "My mission is to build a reliable bridge between ",
      bioBold1: "deep biochemical science",
      bioMid: " and ",
      bioBold2: "real food on your plate",
      bioSuffix:
        ". I believe in welcoming, evidence-based nutrition completely tailored to your routine, free from extreme restriction and food fear-mongering.",
      ctaStart: "Start your plan",
      ctaLattes: "Lattes CV",
      credentialsLabel: "Academic & professional profiles",
      diffEyebrow: "Clinical edge",
      diffTitle:
        "What changes when your dietitian is also a Biochemistry PhD researcher?",
      diffP1Prefix:
        "Modern nutrition is noisy with fad diets, miracle promises, and endless lists of “bad” foods. My training as an ",
      diffP1Bold:
        "MSc and PhD in Biochemistry from the State University of Maringá (UEM)",
      diffP1Suffix:
        " allows me to look beneath the surface, analyzing metabolism, nutrient bioaccessibility, glycemic response, and lab markers with scientific rigor.",
      diffP2Prefix:
        "Yet science only changes lives when it fits your daily routine. Every nutrition plan, neatly organized inside the ",
      diffP2Bold: "DietSystem",
      diffP2Suffix:
        " app with substitution lists and practical guides, is designed for consistency, enjoyment, and lasting health.",
      stat1Sub: "License 20308",
      stat2Sub: "MSc & PhD (UEM)",
      stat3Sub: "Evidence-based",
      clinicalEyebrow: "Individualized care",
      clinicalTitle: "Core pillars of my clinical practice",
      clinicalAreas: [
        {
          number: "1",
          title: "Sustainable Fat Loss",
          description:
            "Metabolism-informed strategies for fat loss with satiety, lean-mass protection, and food freedom, far from yo-yo dieting.",
        },
        {
          number: "2",
          title: "Hypertrophy & Body Composition",
          description:
            "Precise energy and protein planning tailored to muscle gain, workout performance, and recovery.",
        },
        {
          number: "3",
          title: "Women’s Health",
          description:
            "Nutritional care attentive to hormonal balance, daily energy, sleep, gut health, and well-being across every life stage.",
        },
        {
          number: "4",
          title: "Clinical & Metabolic Investigation",
          description:
            "Attentive listening, thorough lab-test interpretation, and symptom tracking translated into practical daily habits.",
        },
      ],
      scienceEyebrow: "Scientific research · Lattes & ORCID",
      scienceTitle: "Research that strengthens every clinical recommendation",
      scienceSubtitle:
        "During my MSc and PhD at the State University of Maringá (UEM, Brazil), I published peer-reviewed international studies directly connected to food science and human metabolism:",
      sciencePillars: [
        {
          badge: "NEPRON · UEM",
          title: "Bioactive Compounds & Antioxidants",
          description:
            "In-depth research characterizing polyphenols, flavonoids, and natural plant fractions (including Stevia rebaudiana and yerba mate), clarifying how functional foods modulate oxidative stress and metabolic health.",
        },
        {
          badge: "Glycemic Metabolism",
          title: "Glycemic Control & Natural Sweeteners",
          description:
            "Scientific studies on the antidiabetic potential of natural extracts and smart replacement of added sugars, bringing clarity grounded in data rather than nutrition myths.",
        },
        {
          badge: "PubMed · ORCID",
          title: "Digestive Bioaccessibility & Supplementation",
          description:
            "International peer-reviewed publications (indexed in PubMed & ORCID) on microencapsulation, digestive stability (bioaccessibility), and whey-protein fortification, ensuring responsible supplementation.",
        },
      ],
      timelineEyebrow: "Education & career",
      timelineTitle: "Academic and clinical journey",
      timeline: [
        {
          period: "HealthTech & Leadership",
          title: "Co-founder · Nutrilha",
          institution: "Cross-Platform Nutrition Care SaaS (Coming soon)",
          detail:
            "Co-building a dedicated digital platform for nutritionists and clients that brings together clinical rigor, daily meal adherence, and intuitive practice management.",
        },
        {
          period: "Current Clinical Practice",
          title: "Online Clinical Dietitian · CRN-7 20308",
          institution: "Digital Practice · DietSystem",
          detail:
            "Individualized nutrition programs (Start Nutri, LC30, and LC60) focused on fat loss, hypertrophy, women’s health, and practical educational e-books.",
        },
        {
          period: "Doctoral Degree",
          title: "PhD in Biochemistry",
          institution: "State University of Maringá (UEM) · NEPRON, Brazil",
          detail:
            "Advanced research in food biochemistry, antioxidant bioactive compounds, digestive bioaccessibility, and functional food/protein applications.",
        },
        {
          period: "Completed in 2022",
          title: "MSc in Biochemistry",
          institution: "State University of Maringá (UEM) · PGB, Brazil",
          detail:
            "Master’s thesis investigating chemical characterization and functional (antioxidant & antidiabetic) properties of bioactive plant fractions.",
        },
        {
          period: "Undergraduate Foundation",
          title: "B.Sc. in Biological Sciences",
          institution: "Federal Institute of Pará (IFPA) · Belém, Brazil",
          detail:
            "Strong foundation in cell biology, human physiology, and science education, helping translate clinical guidance clearly for every patient.",
        },
      ],
      ctaLattesFull: "View full Lattes CV (CNPq)",
      nextEyebrow: "Next step",
      nextTitle:
        "Ready to build your nutrition strategy with science and ease?",
      nextBody:
        "Explore the care options (Start Nutri, LC30, and LC60) or message me on WhatsApp Business so we can choose the best path together.",
      nextPlans: "View plans & pricing",
      nextWhatsapp: "Chat on WhatsApp",
      whatsappMessage:
        "Hello Dr. Letícia! I read your About Me page and would like to know which nutrition plan best fits my goals.",
    },
    materials: {
      backHome: "Back to home",
      eyebrow: "Resource library",
      title: "Nutrition Guides & Resources",
      body: "Practical guides and e-books authored by Dr. Letícia Cabeça to simplify grocery shopping, weekly meal prep, and confident everyday food choices, featuring free downloads and exclusive patient materials.",
      ctaPlans: "Explore plans",
      freeBadge: "Free Guides · Coming soon",
      freeTitle: "Instant download with quick sign-up",
      freeBody:
        "Soon you will be able to download free PDF guides here: just enter your name, email, and WhatsApp to get the download right away.",
      exclusiveBadge: "Patients Only",
      exclusiveTitle: "Body-assessment & clinical support guides",
      exclusiveBodyPrefix:
        "Patients enrolled in Start Nutri, LC30, and LC60 unlock exclusive guides inside the ",
      exclusiveLinkLabel: "Patient Portal",
      exclusiveBodySuffix: " as well as the DietSystem app.",
    },
    contact: {
      backHome: "Back to home",
      eyebrow: "Support & inquiries",
      title: "Get in touch with Dr. Letícia",
      body: "Have questions before choosing between Start Nutri, LC30, or LC60? Message me directly on WhatsApp Business, send an email, or explore my social and academic profiles.",
      ctaWhatsapp: "Open WhatsApp Business",
      ctaEnroll: "Go to registration",
      directChannelsEyebrow: "Official channels",
      directChannelsTitle: "Where to find me",
      whatsappLabel: "WhatsApp Business",
      whatsappSub: "Direct questions & consultation info",
      emailLabel: "Professional Email",
      emailSub: "Direct contact & collaborations",
      instagramLabel: "Instagram",
      instagramSub: "Daily evidence-based nutrition content",
      linkedinLabel: "LinkedIn",
      linkedinSub: "Professional background & network",
      orcidLabel: "ORCID",
      orcidSub: "International scientific publications",
      lattesLabel: "Lattes CV",
      lattesSub: "Complete Brazilian academic CV (CNPq)",
      whatsappMessage:
        "Hello Dr. Letícia! I visited your website and would like to ask about your online nutrition plans.",
    },
    enroll: {
      backHome: "Back to home",
      eyebrow: "Online enrollment",
      title: "Registration Form",
      body: "Enter your personal details, select your plan, apply any promo code, and check out securely via Asaas.",
      phaseTitle: "Online enrollment coming soon",
      phaseBody:
        "Soon you will be able to enroll entirely online: fill in your details, apply a promo code, and pay via Pix or card. In the meantime, enrollment is done via WhatsApp.",
      lgpdNote:
        "Confidential data handled under LGPD privacy standards, used exclusively to craft your nutrition plan.",
      whatsappHelper: "Prefer to start your enrollment right now via WhatsApp?",
      whatsappCta: "Chat on WhatsApp Business",
      whatsappMessage:
        "Hello Dr. Letícia! I would like to enroll in one of your online nutrition plans.",
    },
    patient: {
      backHome: "Back to home",
      eyebrow: "Patient Portal",
      title: "Patient Area",
      body: "Coming soon: a private, password-protected space to follow your entire nutritional journey in one place:",
      cards: [
        {
          title: "Health Questionnaire",
          description:
            "Multi-step clinical intake with auto-save and automatic delivery countdown (5 business days for Start Nutri).",
        },
        {
          title: "Online Consultations",
          description:
            "Online scheduling with a Google Meet link for 1 call (LC30) or 2 calls (LC60).",
        },
        {
          title: "Resources & Status",
          description:
            "Live timeline from payment to DietSystem release + exclusive guide downloads.",
        },
      ],
    },
    admin: {
      backHome: "Back to home",
      badge: "Restricted access",
      title: "Professional Panel · Dr. Letícia",
      body: "Private area for Dr. Letícia to manage patients, appointments, and resources. If you are a patient, please use the Patient Area.",
    },
  },

  "es-ES": {
    nav: {
      brandSubtitle: "Dietista-Nutricionista · CRN-7 20308",
      home: "Inicio",
      about: "Sobre mí",
      plans: "Planes",
      materials: "Recursos",
      contact: "Contacto",
      patientArea: "Área de Paciente",
      patientShort: "Área",
      enroll: "Inscribirse",
      openMenu: "Abrir menú",
      closeMenu: "Cerrar menú",
      languageAria: "Cambiar idioma entre Portugués, Inglés y Español de España",
    },
    footer: {
      subtitle:
        "Dietista-Nutricionista · CRN-7 20308 · Doctora en Bioquímica (UEM, Brasil)",
      about: "Sobre mí",
      plans: "Planes",
      materials: "Recursos",
      enroll: "Inscripción",
      patientArea: "Área de Paciente",
      contact: "Contacto",
      lgpd: "Tus datos personales y clínicos son estrictamente confidenciales y se tratan conforme a la normativa brasileña LGPD, únicamente para elaborar y hacer seguimiento de tu plan nutricional.",
      rights: "Dra. Letícia Cabeça · Todos los derechos reservados",
      adminPanel: "Panel Profesional",
    },
    home: {
      heroEyebrow: "Dietista-Nutricionista · CRN-7 20308",
      heroTitle:
        "Libérate de las dietas restrictivas y consigue resultados que encajen en tu día a día",
      heroSubtitlePrefix: "Uniendo el rigor científico del ",
      heroSubtitleBold: "Doctorado en Bioquímica",
      heroSubtitleSuffix:
        " con un acompañamiento clínico cercano, aprenderás a alimentarte con equilibrio, claridad y constancia, sin culpas ni terrorismo nutricional.",
      heroCta: "Ver los planes",
      heroAboutLink: "Sobre mí",
      heroTrust: ["Doctora en Bioquímica (UEM)", "100% online, desde cualquier lugar", "Planes desde R$ 100", "Pix o tarjeta"],
      heroBadgeSub: "Doctora en Bioquímica · UEM",
      objectivesEyebrow: "Objetivos",
      objectivesTitle:
        "Imagina tu día a día con un acompañamiento nutricional hecho a tu medida",
      objectives: [
        "Construir una relación tranquila con la comida, sin culpas ni listas interminables de alimentos prohibidos.",
        "Lograr pérdida de grasa o ganancia muscular de forma sostenible, respetando tu metabolismo.",
        "Ganar energía, bienestar y claridad en tus analíticas mediante una investigación clínica rigurosa.",
        "Tener autonomía real con un plan alimentario práctico y listas de equivalencias siempre en el móvil.",
      ],
      approachEyebrow: "Nuestro enfoque",
      approachTitle: "¿Por qué mi método une Bioquímica y vida real?",
      approachP1:
        "La mayoría de las dietas fracasan no por falta de fuerza de voluntad, sino porque se diseñan ignorando tu metabolismo, tus horarios y lo que de verdad te gusta comer.",
      approachP2Prefix: "Como ",
      approachP2Bold:
        "Dietista-Nutricionista Clínica (CRN-7 20308) y Doctora en Bioquímica por la UEM",
      approachP2Suffix:
        ", analizo cómo interactúan los nutrientes, los compuestos bioactivos, tus analíticas y tus hábitos en el organismo, traduciendo la ciencia compleja en pautas sencillas de aplicar.",
      approachP3Prefix: "Tanto en ",
      approachP3Mid: " como en el seguimiento por videollamada (",
      approachP3Suffix:
        "), recibes tu plan individualizado con listas de intercambios en la app DietSystem para avanzar con seguridad y constancia.",
      approachCta: "Conoce mi trayectoria y Lattes",
      resultsEyebrow: "Resultados",
      resultsTitle:
        "Con el acompañamiento adecuado, esto es lo que puedes conseguir",
      results: [
        {
          title: "Pérdida de peso sostenible",
          description:
            "Estrategia diseñada para reducir grasa corporal con saciedad, protegiendo la masa muscular y evitando el efecto rebote.",
        },
        {
          title: "Hipertrofia y composición corporal",
          description:
            "Cálculo energético y proteico adaptado a tus entrenamientos, rendimiento y recuperación real.",
        },
        {
          title: "Salud de la Mujer",
          description:
            "Cuidado nutricional atento a las fases hormonales, síntomas clínicos, salud intestinal, descanso y bienestar femenino.",
        },
        {
          title: "Autonomía y constancia",
          description:
            "Aprende a elegir bien al comer fuera, hacer la compra o viajar, sin caer en extremos ni obsesiones.",
        },
      ],
      advantagesEyebrow: "Ventajas",
      advantagesTitle: "Qué incluye mi acompañamiento nutricional",
      advantagesSubtitle:
        "Una estructura clínica completa para llevar la nutrición basada en evidencia a tu rutina real.",
      advantagesCta: "Empezar ahora",
      advantages: [
        {
          number: "1",
          title: "Investigación clínica y bioquímica",
          description:
            "Evaluación individualizada de tu rutina, síntomas, analíticas de laboratorio e historial alimentario con sólida base científica.",
        },
        {
          number: "2",
          title: "Plan flexible en la app DietSystem",
          description:
            "Menú estructurado según tus gustos y presupuesto, con lista completa de sustituciones siempre a mano en el móvil.",
        },
        {
          number: "3",
          title: "Soporte directo por WhatsApp",
          description:
            "En los planes LC30 (30 días) y LC60 (60 días), dispones de canal directo para resolver dudas y ajustar el plan sobre la marcha.",
        },
        {
          number: "4",
          title: "Guías y materiales exclusivos",
          description:
            "Acceso a guías de valoración física por fotos y medidas, materiales de apoyo y recursos prácticos para tu semana.",
        },
      ],
      quoteEyebrow: "Compromiso clínico",
      quoteText:
        "«Ciencia aplicada con empatía: el mejor plan alimentario es aquel que respeta tu bioquímica y encaja en tu vida real.»",
      quoteAuthor: "Dra. Letícia Cabeça · CRN-7 20308",
      journeyEyebrow: "Tu recorrido",
      journeyTitle: "Cómo funciona desde la inscripción hasta tu plan",
      journeySteps: [
        {
          title: "Inscripción online y cupón",
          description:
            "Elige entre Start Nutri, LC30 o LC60, completa tu registro seguro (LGPD), aplica tu código promocional si tienes uno y finaliza el pago vía Asaas.",
        },
        {
          title: "Cuestionario clínico detallado",
          description:
            "Respondes a una anamnesis completa sobre tu rutina, preferencias, entrenamientos y objetivos para cuidar cada detalle.",
        },
        {
          title: "Elaboración o videollamada",
          description:
            "En Start Nutri preparo tu plan en un máximo de 5 días laborables. En LC30 y LC60 nos reunimos en directo por videollamada (50–60 min).",
        },
        {
          title: "Plan en DietSystem y evolución",
          description:
            "Tu plan, lista de intercambios y materiales se activan en la app DietSystem (en un máximo de 48h tras la consulta en LC30/LC60) con seguimiento.",
        },
      ],
      nutrilhaEyebrow: "Innovación · Ecosistema",
      nutrilhaBadge: "Próximamente · Cofundadora",
      nutrilhaTitle: "Nutrilha: el siguiente paso del seguimiento nutricional",
      nutrilhaSlogan: "«Cada comida, un paso.»",
      nutrilhaIntro:
        "Además de mi consulta clínica (actualmente gestionada mediante la app DietSystem), soy cofundadora de Nutrilha, una plataforma tecnológica multiplataforma en desarrollo para impulsar la constancia diaria entre nutricionistas y pacientes.",
      nutrilhaForPatientsTitle: "Para mis pacientes",
      nutrilhaForPatientsBody:
        "Muy pronto disfrutarás de una experiencia aún más cercana: plan nutricional, registros diarios, evolución continua y seguimiento centralizado en una sola app.",
      nutrilhaForNutrisTitle: "Para nutricionistas",
      nutrilhaForNutrisBody:
        "Creada desde la práctica clínica real para que compañeros nutricionistas gestionen clientes, dietas, adherencia y evolución con tecnología segura e intuitiva.",
      nutrilhaCta: "Quiero saber más de Nutrilha",
      nutrilhaWhatsappMessage:
        "¡Hola, Dra. Letícia! He visto en tu web el proyecto Nutrilha y me gustaría recibir novedades cuando se lance.",
      faqEyebrow: "Preguntas frecuentes",
      faqTitle: "Dudas habituales",
      faqItems: [
        {
          question: "¿Cuál es la diferencia entre Start Nutri, LC30 y LC60?",
          answer:
            "Start Nutri (R$ 100) es una asesoría 100% asíncrona (sin videollamada): rellenas el cuestionario detallado y recibes tu plan individualizado con equivalencias en DietSystem en un máximo de 5 días laborables. LC30 (R$ 200) incluye 1 consulta online en directo por videollamada, entrega del plan en 48h y 30 días de soporte por WhatsApp. LC60 (R$ 360) es el seguimiento bimestral completo con 2 consultas (inicial + revisión a los 30 días), actualización del plan y soporte directo por WhatsApp durante los 60 días.",
        },
        {
          question: "¿Cómo se entrega el plan en la aplicación DietSystem?",
          answer:
            "En cuanto el plan está listo, recibes tus credenciales personales para la app DietSystem, donde tendrás organizadas todas las comidas, opciones equivalentes en la lista de sustituciones, pautas prácticas y materiales complementarios.",
        },
        {
          question: "¿Cómo funcionan el pago y los cupones de descuento?",
          answer:
            "Los cobros se gestionan en reales brasileños (BRL) a través de Asaas (Pix o tarjeta). Si dispones de un cupón de descuento o colaboración, solo tienes que introducirlo durante la inscripción para aplicar el descuento automáticamente.",
        },
        {
          question: "¿Necesito tener analíticas de sangre recientes antes de empezar?",
          answer:
            "No es imprescindible contar con analíticas previas para comenzar. Si ya tienes análisis de los últimos meses, puedes compartirlos para su valoración clínica; si no, comentaremos qué parámetros resulta útil revisar en tu caso.",
        },
        {
          question: "¿Puedo contratar el servicio si vivo en España o fuera de Brasil?",
          answer:
            "¡Sí! Los tres formatos (Start Nutri, LC30 y LC60) son 100% online y están pensados para atender a pacientes tanto en Brasil como en el extranjero, adaptándonos a los husos horarios y a los alimentos disponibles en tu país.",
        },
      ],
      finalCtaEyebrow: "¿Empezamos?",
      finalCtaTitle: "Transforma tu relación con la alimentación hoy mismo",
      finalCtaBody:
        "Rellena el formulario inicial para elegir tu plan (con cupón de descuento si dispones de uno) o escríbeme directamente por WhatsApp Business para resolver cualquier duda antes de reservar.",
      finalCtaEnroll: "Iniciar inscripción",
      finalCtaWhatsapp: "Escribir por WhatsApp",
      whatsappMessage:
        "¡Hola, Dra. Letícia! He visitado tu web y me gustaría consultarte una duda sobre los planes de acompañamiento nutricional.",
    },
    plansSection: {
      eyebrow: "Planes y acompañamiento",
      title: "Elige el formato ideal para tu momento actual",
      subtitle:
        "Desde planificación alimentaria asíncrona hasta seguimiento bimestral por videollamada. Todos entregados en DietSystem (precios en BRL, compatibles con cupones).",
      mostCompleteBadge: "Más completo",
      paymentHint: "Cobro en BRL",
      contractPrefix: "Contratar",
      seeForWhom: (name) => `Ver para quién es ${name} ↓`,
      detailsEyebrow: "Detalles del formato",
      forWhomTitle: (name) => `¿Para quién está pensado ${name}?`,
      includedLabel: "Qué incluye",
      wantPlan: (name) => `Elegir ${name}`,
      planOverrides: {
        "start-nutri": {
          badge: "Asesoría Nutricional Asíncrona",
          subtitle: "SIN VIDEOLLAMADA",
          shortDescription:
            "Servicio de planificación alimentaria 100% online y asíncrono (sin videollamada), ideal para quienes buscan organización nutricional práctica adaptada a su rutina y objetivos.",
          deliverySlaText:
            "Entrega: hasta 5 días laborables tras completar el cuestionario",
          highlights: [
            "Planificación alimentaria individualizada",
            "Lista de equivalencias y materiales de apoyo en la app DietSystem",
            "Entrega en un máximo de 5 días laborables tras el cuestionario",
          ],
          audiencePoints: [
            {
              title: "Agenda apretada",
              description:
                "Quienes necesitan organización alimentaria práctica sin encajar una consulta en directo en su calendario.",
            },
            {
              title: "Primer paso",
              description:
                "Quienes desean iniciar un cambio alimentario con orientación individualizada e inversión accesible.",
            },
            {
              title: "Autonomía diaria",
              description:
                "Quienes prefieren completar un cuestionario detallado y consultarlo todo cómodamente en DietSystem.",
            },
            {
              title: "Seguridad al elegir",
              description:
                "Quienes buscan un plan estructurado con lista de intercambios para no dudar a la hora de comer.",
            },
          ],
          includedItems: [
            "Análisis completo del cuestionario detallado (rutina, gustos, historial y entrenamientos)",
            "Cálculo y diseño del plan alimentario individualizado con lista de equivalencias",
            "Acceso al plan y guías de apoyo en la aplicación DietSystem",
            "Plazo de entrega: hasta 5 días laborables tras enviar el cuestionario completo",
          ],
        },
        lc30: {
          badge: "Seguimiento Mensual",
          subtitle: "1 CONSULTA",
          shortDescription:
            "Consulta nutricional individualizada por videollamada (50–60 minutos) centrada en investigación clínica, mejora de hábitos y estrategia nutricional a medida.",
          deliverySlaText:
            "Plan disponible en DietSystem en un máximo de 48h tras la consulta",
          highlights: [
            "Consulta por videollamada con enfoque en investigación clínica",
            "Ajuste de hábitos y estrategia personalizada",
            "Plan en la app DietSystem en hasta 48h tras la consulta",
            "Materiales complementarios y soporte por WhatsApp durante 30 días",
          ],
          audiencePoints: [
            {
              title: "Investigación clínica",
              description:
                "Quienes buscan una valoración profunda por videollamada, con escucha atenta y criterio científico.",
            },
            {
              title: "Acompañamiento cercano",
              description:
                "Quienes desean consolidar hábitos durante 30 días con soporte por WhatsApp para dudas del día a día.",
            },
            {
              title: "Plan claro y práctico",
              description:
                "Quienes quieren recibir su pauta en DietSystem en 48h con total claridad para aplicarla en casa.",
            },
            {
              title: "Progreso continuo",
              description:
                "Quienes buscan un mes de dirección clara para ganar constancia y probar ajustes con seguridad.",
            },
          ],
          includedItems: [
            "Preconsulta con cuestionario clínico y guía de valoración física por fotos y medidas",
            "Consulta online en directo (50–60 min) para anamnesis profunda y definición de objetivos",
            "Plan alimentario individualizado publicado en DietSystem en hasta 48h tras la consulta",
            "Materiales complementarios y soporte vía WhatsApp durante 30 días",
          ],
        },
        lc60: {
          badge: "Seguimiento Bimestral",
          subtitle: "2 CONSULTAS",
          shortDescription:
            "Programa de acompañamiento continuo de 60 días orientado a una evolución sólida, revisiones estratégicas y soporte cercano para afianzar la adherencia.",
          deliverySlaText:
            "Plan en DietSystem en hasta 48h tras cada consulta",
          highlights: [
            "Consultas por videollamada con enfoque en investigación clínica",
            "Ajuste de hábitos y estrategia personalizada",
            "Plan en la app DietSystem en hasta 48h tras la consulta",
            "Materiales complementarios y soporte por WhatsApp durante 60 días",
          ],
          audiencePoints: [
            {
              title: "Más tiempo para afinar",
              description:
                "Quienes buscan un seguimiento bimestral con dos consultas para evaluar respuestas y ajustar con calma.",
            },
            {
              title: "Seguimiento clínico profundo",
              description:
                "Quienes valoran observar analíticas, síntomas y hábitos a lo largo de dos meses completos.",
            },
            {
              title: "Soporte continuo 60 días",
              description:
                "Quienes prefieren tener apoyo cercano por WhatsApp durante dos meses para mantener la constancia.",
            },
            {
              title: "Resultados duraderos",
              description:
                "Quienes quieren cambios sostenibles con entrega en 48h y actualización del plan a los 30 días.",
            },
          ],
          includedItems: [
            "2 consultas online en directo (consulta inicial + revisión y ajuste de estrategia a los 30 días)",
            "Seguimiento evolutivo por fotos y medidas en la app (a los 30 y 60 días)",
            "Una actualización completa del plan y lista de sustituciones al cumplir los 30 días",
            "Soporte directo por WhatsApp durante los 60 días del programa",
          ],
        },
      },
    },
    about: {
      eyebrow: "Sobre mí",
      cofounderBadge: "Cofundadora de Nutrilha",
      subtitle:
        "Cynthia Letícia Serra Cabeça · CRN-7 20308 · Doctora en Bioquímica",
      bioPrefix: "Mi propósito es tender un puente riguroso entre la ",
      bioBold1: "ciencia profunda de la bioquímica",
      bioMid: " y la ",
      bioBold2: "comida real en tu plato",
      bioSuffix:
        ". Creo en una nutrición cercana, basada en evidencia científica y adaptada a tu rutina, sin dietas extremas ni terrorismo nutricional.",
      ctaStart: "Empezar acompañamiento",
      ctaLattes: "Currículo Lattes",
      credentialsLabel: "Perfiles científicos y profesionales",
      diffEyebrow: "Valor diferencial",
      diffTitle:
        "¿Qué cambia cuando tu nutricionista es también investigadora en Bioquímica?",
      diffP1Prefix:
        "La nutrición actual está rodeada de ruido, modas pasajeras y listas interminables de alimentos «prohibidos». Mi formación como ",
      diffP1Bold:
        "Máster y Doctora en Bioquímica por la Universidad Estatal de Maringá (UEM, Brasil)",
      diffP1Suffix:
        " me permite ir más allá de lo superficial: analizar el metabolismo, la bioaccesibilidad real de los nutrientes, la respuesta glucémica y tus analíticas con rigor.",
      diffP2Prefix:
        "Pero la ciencia solo transforma vidas cuando encaja en tu rutina. Por eso cada plan, organizado con claridad en la app ",
      diffP2Bold: "DietSystem",
      diffP2Suffix:
        " con listas de equivalencias y guías prácticas, busca constancia, disfrute al comer y resultados duraderos.",
      stat1Sub: "Colegiada 20308",
      stat2Sub: "Máster y Doctorado",
      stat3Sub: "Evidencia clínica",
      clinicalEyebrow: "Atención individualizada",
      clinicalTitle: "Áreas principales de mi consulta clínica",
      clinicalAreas: [
        {
          number: "1",
          title: "Pérdida de Peso Sostenible",
          description:
            "Estrategias con base metabólica para perder grasa con saciedad, cuidando la masa muscular y tu libertad alimentaria.",
        },
        {
          number: "2",
          title: "Hipertrofia y Composición Corporal",
          description:
            "Planificación energética y proteica calculada para ganar masa muscular, rendir en tus entrenamientos y recuperarte bien.",
        },
        {
          number: "3",
          title: "Salud de la Mujer",
          description:
            "Cuidado nutricional adaptado a cada etapa hormonal, niveles de energía, descanso, salud digestiva y bienestar integral.",
        },
        {
          number: "4",
          title: "Investigación Clínica y Metabolismo",
          description:
            "Escucha profunda, interpretación cuidadosa de analíticas y seguimiento de síntomas con pautas realistas para tu semana.",
        },
      ],
      scienceEyebrow: "Producción científica · Lattes y ORCID",
      scienceTitle: "Investigación que respalda cada decisión clínica",
      scienceSubtitle:
        "Durante mi Máster y Doctorado en la Universidad Estatal de Maringá (UEM), he publicado estudios en revistas científicas internacionales directamente relacionados con la ciencia de los alimentos y el metabolismo humano:",
      sciencePillars: [
        {
          badge: "NEPRON · UEM",
          title: "Compuestos Bioactivos y Antioxidantes",
          description:
            "Investigación en polifenoles, flavonoides y fracciones vegetales bioactivas (como Stevia rebaudiana y yerba mate), comprendiendo cómo los alimentos funcionales modulan el estrés oxidativo y la salud metabólica.",
        },
        {
          badge: "Metabolismo Glucémico",
          title: "Control Glucémico y Edulcorantes Naturales",
          description:
            "Estudios científicos sobre el potencial antidiabético de extractos naturales y la sustitución inteligente de azúcares añadidos, aportando criterio basado en datos, no en mitos.",
        },
        {
          badge: "PubMed · ORCID",
          title: "Bioaccesibilidad Digestiva y Suplementación",
          description:
            "Publicaciones internacionales indexadas en PubMed y ORCID sobre microencapsulación, estabilidad digestiva (bioaccesibilidad) y enriquecimiento proteico (whey protein) para una suplementación responsable.",
        },
      ],
      timelineEyebrow: "Formación y trayectoria",
      timelineTitle: "Recorrido académico y clínico",
      timeline: [
        {
          period: "Emprendimiento e Innovación",
          title: "Cofundadora · Nutrilha",
          institution: "Plataforma SaaS de Seguimiento Nutricional (Próximamente)",
          detail:
            "Cocreadora de una plataforma multiplataforma para nutricionistas y pacientes que une rigor clínico, seguimiento diario y gestión inteligente de planes alimentarios.",
        },
        {
          period: "Práctica Clínica Actual",
          title: "Dietista-Nutricionista Clínica Online · CRN-7 20308",
          institution: "Consulta Digital · DietSystem",
          detail:
            "Acompañamientos individualizados (Start Nutri, LC30 y LC60) enfocados en pérdida de peso, hipertrofia, salud femenina y materiales educativos prácticos.",
        },
        {
          period: "Doctorado",
          title: "Doctora en Bioquímica",
          institution: "Universidad Estatal de Maringá (UEM) · NEPRON, Brasil",
          detail:
            "Investigación avanzada en bioquímica de los alimentos, compuestos antioxidantes bioactivos, bioaccesibilidad digestiva y aplicaciones en alimentos funcionales.",
        },
        {
          period: "Finalizado en 2022",
          title: "Máster en Bioquímica",
          institution: "Universidad Estatal de Maringá (UEM) · PGB, Brasil",
          detail:
            "Trabajo de máster centrado en la caracterización y propiedades antioxidantes y antidiabéticas de fracciones bioactivas vegetales.",
        },
        {
          period: "Formación Científica Base",
          title: "Graduada en Ciencias Biológicas",
          institution: "Instituto Federal do Pará (IFPA) · Belém, Brasil",
          detail:
            "Sólida base en biología celular, fisiología humana y didáctica para explicar cada recomendación nutricional con cercanía y claridad.",
        },
      ],
      ctaLattesFull: "Consultar Currículo Lattes completo (CNPq)",
      nextEyebrow: "Siguiente paso",
      nextTitle:
        "¿Lista/o para construir tu estrategia nutricional con ciencia y tranquilidad?",
      nextBody:
        "Descubre los formatos disponibles (Start Nutri, LC30 y LC60) o escríbeme por WhatsApp Business para valorar juntos cuál encaja mejor contigo.",
      nextPlans: "Ver planes y precios",
      nextWhatsapp: "Escribir por WhatsApp",
      whatsappMessage:
        "¡Hola, Dra. Letícia! He leído tu sección Sobre mí y me gustaría saber qué plan encaja mejor con mi objetivo.",
    },
    materials: {
      backHome: "Volver al inicio",
      eyebrow: "Biblioteca de recursos",
      title: "Guías y Materiales Nutricionales",
      body: "Guías prácticas y e-books elaborados por la Dra. Letícia Cabeça para facilitar la compra, la organización semanal y tus decisiones diarias, con descargas gratuitas y materiales exclusivos para pacientes.",
      ctaPlans: "Ver los planes",
      freeBadge: "Guías Gratuitas · Próximamente",
      freeTitle: "Descarga inmediata con registro rápido",
      freeBody:
        "Muy pronto podrás descargar aquí guías gratuitas en PDF: solo tendrás que indicar tu nombre, correo y WhatsApp para recibir la descarga al instante.",
      exclusiveBadge: "Exclusivo para Pacientes",
      exclusiveTitle: "Guías de valoración física y apoyo clínico",
      exclusiveBodyPrefix:
        "Los pacientes de Start Nutri, LC30 y LC60 acceden a estos materiales exclusivos desde el ",
      exclusiveLinkLabel: "Área de Paciente",
      exclusiveBodySuffix: " y también en la app DietSystem.",
    },
    contact: {
      backHome: "Volver al inicio",
      eyebrow: "Atención y consultas",
      title: "Habla con la Dra. Letícia",
      body: "¿Tienes alguna duda antes de elegir entre Start Nutri, LC30 o LC60? Puedes escribirme directamente por WhatsApp Business, enviarme un correo electrónico o consultar mis perfiles profesionales y científicos.",
      ctaWhatsapp: "Abrir WhatsApp Business",
      ctaEnroll: "Ir a inscripción",
      directChannelsEyebrow: "Canales oficiales",
      directChannelsTitle: "Dónde encontrarme",
      whatsappLabel: "WhatsApp Business",
      whatsappSub: "Consultas directas y dudas sobre planes",
      emailLabel: "Correo profesional",
      emailSub: "Contacto directo y colaboraciones",
      instagramLabel: "Instagram",
      instagramSub: "Divulgación diaria de nutrición basada en evidencia",
      linkedinLabel: "LinkedIn",
      linkedinSub: "Trayectoria profesional y red de contactos",
      orcidLabel: "ORCID",
      orcidSub: "Publicaciones científicas internacionales",
      lattesLabel: "Currículo Lattes",
      lattesSub: "Trayectoria académica completa (CNPq)",
      whatsappMessage:
        "¡Hola, Dra. Letícia! He visitado tu web y me gustaría resolver una duda sobre tus planes nutricionales.",
    },
    enroll: {
      backHome: "Volver al inicio",
      eyebrow: "Inscripción online",
      title: "Formulario de Registro",
      body: "Introduce tus datos personales, selecciona tu plan, aplica tu cupón de descuento si dispones de uno y realiza el pago de forma segura con Asaas.",
      phaseTitle: "Inscripción online próximamente",
      phaseBody:
        "Muy pronto podrás hacer toda la inscripción aquí: rellenar tus datos, aplicar un cupón y pagar con Pix o tarjeta. Mientras tanto, la inscripción se realiza por WhatsApp.",
      lgpdNote:
        "Datos confidenciales tratados conforme a la normativa LGPD, utilizados exclusivamente para elaborar tu plan nutricional.",
      whatsappHelper: "¿Prefieres iniciar tu inscripción ahora mismo por WhatsApp?",
      whatsappCta: "Escribir por WhatsApp Business",
      whatsappMessage:
        "¡Hola, Dra. Letícia! Me gustaría inscribirme en uno de tus planes de acompañamiento nutricional.",
    },
    patient: {
      backHome: "Volver al inicio",
      eyebrow: "Portal del Paciente",
      title: "Área de Paciente",
      body: "Próximamente, un espacio privado con acceso propio para seguir todo tu proceso nutricional desde un mismo lugar:",
      cards: [
        {
          title: "Cuestionario de Salud",
          description:
            "Anamnesis por pasos con guardado automático y contador de entrega (5 días laborables en Start Nutri).",
        },
        {
          title: "Consultas Online",
          description:
            "Reserva online con enlace de Google Meet para 1 consulta (LC30) o 2 consultas (LC60).",
        },
        {
          title: "Recursos y Estado",
          description:
            "Seguimiento paso a paso hasta la publicación en DietSystem y descargas exclusivas.",
        },
      ],
    },
    admin: {
      backHome: "Volver al inicio",
      badge: "Acceso restringido",
      title: "Panel Profesional · Dra. Letícia",
      body: "Área privada de la Dra. Letícia para gestionar pacientes, consultas y materiales. Si eres paciente, utiliza el Área de Paciente.",
    },
  },
};

export function getDictionary(locale: Locale): SiteDictionary {
  return TRANSLATIONS[locale];
}
