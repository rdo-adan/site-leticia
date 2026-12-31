"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  ExternalLink,
  MessageCircle,
  MessageCircleQuestion,
  RotateCcw,
  X,
} from "lucide-react";
import { LCMonogram } from "@/components/brand/LCMonogram";
import { useLanguage, type Locale } from "@/lib/i18n/context";
import { SITE_CONFIG } from "@/lib/site-config";
import { buildWhatsAppUrl, cn } from "@/lib/utils";

type NodeId =
  | "root"
  | "choose-plan"
  | "rec-start-nutri"
  | "rec-lc30"
  | "rec-lc60"
  | "clinical-goals"
  | "prices-coupons"
  | "live-call-schedule"
  | "exams-assessment"
  | "dietsystem-sla"
  | "free-materials"
  | "international"
  | "about-leticia"
  | "nutrilha-partners";

interface ChatActionLink {
  label: string;
  href: string;
  external?: boolean;
  primary?: boolean;
}

interface ChatOption {
  label: string;
  next: NodeId;
}

interface ChatNode {
  answer: string;
  links?: ChatActionLink[];
  options: ChatOption[];
}

interface ChatUiStrings {
  fabLabel: string;
  headerTitle: string;
  headerSub: string;
  resetLabel: string;
  closeLabel: string;
  whatsappFooter: string;
  whatsappDefaultMsg: string;
  nodes: Record<NodeId, ChatNode>;
}

const CHAT_CONTENT: Record<Locale, ChatUiStrings> = {
  "pt-BR": {
    fabLabel: "Tire suas dúvidas",
    headerTitle: "Assistente · Dra. Letícia",
    headerSub: "Respostas rápidas e links diretos",
    resetLabel: "Reiniciar conversa",
    closeLabel: "Fechar assistente",
    whatsappFooter: "Prefere falar direto no WhatsApp Business?",
    whatsappDefaultMsg:
      "Olá, Dra. Letícia! Estava no assistente do site e gostaria de tirar uma dúvida sobre os planos.",
    nodes: {
      root: {
        answer:
          "Olá! Sou o assistente do site da Dra. Letícia Cabeça. Escolha o tema abaixo para ver respostas rápidas e links diretos:",
        options: [
          { label: "1. Qual plano é ideal para mim?", next: "choose-plan" },
          {
            label: "2. Emagrecimento, hipertrofia ou saúde da mulher",
            next: "clinical-goals",
          },
          {
            label: "3. Valores, pagamento (Pix/Cartão) e cupons",
            next: "prices-coupons",
          },
          {
            label: "4. Consulta por videochamada, horários e reagendamento",
            next: "live-call-schedule",
          },
          {
            label: "5. Exames de sangue e avaliação física à distância",
            next: "exams-assessment",
          },
          {
            label: "6. Como recebo o plano e prazos",
            next: "dietsystem-sla",
          },
          {
            label: "7. Materiais e guias gratuitos em PDF",
            next: "free-materials",
          },
          {
            label: "8. Moro em outra cidade ou fora do Brasil",
            next: "international",
          },
          {
            label: "9. Formação, CRN e currículo da Dra. Letícia",
            next: "about-leticia",
          },
          {
            label: "10. Sou nutricionista / Nutrilha / Parcerias",
            next: "nutrilha-partners",
          },
        ],
      },
      "choose-plan": {
        answer:
          "Ótima pergunta! Qual destas rotinas combina mais com o seu momento atual?",
        options: [
          {
            label: "Rotina corrida, sem videochamada (Start Nutri · R$ 100)",
            next: "rec-start-nutri",
          },
          {
            label: "1 consulta ao vivo + 30 dias WhatsApp (LC30 · R$ 200)",
            next: "rec-lc30",
          },
          {
            label: "2 consultas + 60 dias de suporte completo (LC60 · R$ 360)",
            next: "rec-lc60",
          },
          { label: "← Voltar a todos os temas", next: "root" },
        ],
      },
      "rec-start-nutri": {
        answer:
          "O ideal para você é o Start Nutri (R$ 100): consultoria 100% online e assíncrona. Você preenche o questionário detalhado e recebe seu plano alimentar individualizado + lista de substituições na Área do Paciente em até 5 dias úteis.",
        links: [
          {
            label: "Ir para inscrição do Start Nutri",
            href: "/inscricao?plano=start-nutri",
            primary: true,
          },
          { label: "Ver detalhes do Start Nutri", href: "/#start-nutri" },
          {
            label: "Tirar dúvida no WhatsApp",
            href: buildWhatsAppUrl(
              "Olá, Dra. Letícia! O assistente do site me recomendou o Start Nutri (R$ 100) e gostaria de tirar uma dúvida."
            ),
            external: true,
          },
        ],
        options: [
          { label: "Comparar com LC30 ou LC60", next: "choose-plan" },
          { label: "Pagamento e cupons de desconto", next: "prices-coupons" },
          { label: "← Todos os temas", next: "root" },
        ],
      },
      "rec-lc30": {
        answer:
          "O LC30 (R$ 200) é o acompanhamento mensal com 1 consulta ao vivo por videochamada (50–60 min), investigação clínica, guia de avaliação física por fotos/medidas, plano na Área do Paciente em até 48h e suporte via WhatsApp por 30 dias.",
        links: [
          {
            label: "Ir para inscrição do LC30",
            href: "/inscricao?plano=lc30",
            primary: true,
          },
          { label: "Ver detalhes do LC30", href: "/#lc30" },
          {
            label: "Tirar dúvida no WhatsApp",
            href: buildWhatsAppUrl(
              "Olá, Dra. Letícia! O assistente do site me recomendou o LC30 (R$ 200) e gostaria de tirar uma dúvida."
            ),
            external: true,
          },
        ],
        options: [
          { label: "Ver opção bimestral (LC60)", next: "rec-lc60" },
          { label: "Como funciona a videochamada?", next: "live-call-schedule" },
          { label: "← Todos os temas", next: "root" },
        ],
      },
      "rec-lc60": {
        answer:
          "O LC60 (R$ 360) é o acompanhamento mais completo: 2 consultas online ao vivo (inicial + reavaliação após 30 dias), avaliação evolutiva em 30 e 60 dias, atualização do plano alimentar e suporte direto via WhatsApp por 60 dias.",
        links: [
          {
            label: "Ir para inscrição do LC60",
            href: "/inscricao?plano=lc60",
            primary: true,
          },
          { label: "Ver detalhes do LC60", href: "/#lc60" },
          {
            label: "Tirar dúvida no WhatsApp",
            href: buildWhatsAppUrl(
              "Olá, Dra. Letícia! O assistente do site me recomendou o LC60 (R$ 360) e gostaria de tirar uma dúvida."
            ),
            external: true,
          },
        ],
        options: [
          { label: "Exames e avaliação física", next: "exams-assessment" },
          { label: "Pagamento e cupons", next: "prices-coupons" },
          { label: "← Todos os temas", next: "root" },
        ],
      },
      "clinical-goals": {
        answer:
          "Sim! A Dra. Letícia atua com foco em emagrecimento sustentável, hipertrofia/composição corporal, saúde da mulher e investigação clínica metabólica — sempre baseada em evidências científicas e sem dietas extremas. Para casos que exigem análise detalhada de exames ou sintomas, os planos LC30 e LC60 são os mais indicados.",
        links: [
          { label: "Ver frentes clínicas (Quem Sou Eu)", href: "/quem-sou-eu", primary: true },
          { label: "Comparar planos", href: "/#planos" },
          {
            label: "Contar meu objetivo no WhatsApp",
            href: buildWhatsAppUrl(
              "Olá, Dra. Letícia! Quero saber qual plano é melhor para o meu objetivo clínico."
            ),
            external: true,
          },
        ],
        options: [
          { label: "Me ajude a escolher o plano", next: "choose-plan" },
          { label: "Preciso de exames antes?", next: "exams-assessment" },
          { label: "← Todos os temas", next: "root" },
        ],
      },
      "prices-coupons": {
        answer:
          "Valores oficiais: Start Nutri (R$ 100), LC30 (R$ 200) e LC60 (R$ 360). O pagamento é processado pelo Asaas via Pix ou cartão de crédito. Se você tem um cupom de parceria ou campanha, informe na inscrição para aplicar o desconto automaticamente.",
        links: [
          {
            label: "Ir para Inscrição",
            href: "/inscricao",
            primary: true,
          },
          { label: "Ver comparativo dos 3 planos", href: "/#planos" },
        ],
        options: [
          { label: "Me ajude a escolher o plano", next: "choose-plan" },
          { label: "Prazos e entrega do plano", next: "dietsystem-sla" },
          { label: "← Todos os temas", next: "root" },
        ],
      },
      "live-call-schedule": {
        answer:
          "Nos planos LC30 e LC60, a consulta ao vivo dura em média 50 a 60 minutos por videochamada. Após a inscrição e confirmação do pagamento, você escolhe o melhor horário disponível na agenda da Dra. Letícia e recebe o link da chamada. Caso precise reagendar, basta avisar com antecedência pelo WhatsApp.",
        links: [
          { label: "Contratar LC30 ou LC60", href: "/inscricao?plano=lc30", primary: true },
          {
            label: "Consultar disponibilidade no WhatsApp",
            href: buildWhatsAppUrl(
              "Olá, Dra. Letícia! Gostaria de consultar os horários disponíveis para a consulta online."
            ),
            external: true,
          },
        ],
        options: [
          { label: "Preciso enviar exames antes?", next: "exams-assessment" },
          { label: "Como recebo o plano depois?", next: "dietsystem-sla" },
          { label: "← Todos os temas", next: "root" },
        ],
      },
      "exams-assessment": {
        answer:
          "Não é obrigatório ter exames recentes para começar! Se você já tiver exames dos últimos meses, pode enviar para análise clínica. Para avaliação física online (LC30 e LC60), você recebe o Guia Oficial de Avaliação Física por Fotos e Medidas para acompanhar sua evolução com precisão.",
        links: [
          { label: "Ver guia exclusivo em Materiais", href: "/materiais", primary: true },
          { label: "Ver LC30 e LC60", href: "/#lc30" },
        ],
        options: [
          { label: "Como funciona a videochamada?", next: "live-call-schedule" },
          { label: "← Todos os temas", next: "root" },
        ],
      },
      "dietsystem-sla": {
        answer:
          "Todos os planos são liberados na Área do Paciente com cardápio, lista de substituições e materiais de apoio. Prazos: até 5 dias úteis após o questionário (Start Nutri) ou até 48h após a consulta ao vivo (LC30 e LC60). Nos planos LC30 e LC60 há suporte direto via WhatsApp por 30 ou 60 dias.",
        links: [
          { label: "Ver Área do Paciente", href: "/paciente", primary: true },
          { label: "Iniciar inscrição", href: "/inscricao" },
        ],
        options: [
          { label: "Qual plano combina comigo?", next: "choose-plan" },
          { label: "Materiais gratuitos em PDF", next: "free-materials" },
          { label: "← Todos os temas", next: "root" },
        ],
      },
      "free-materials": {
        answer:
          "Na página de Materiais temos 3 guias gratuitos completos em PDF prontos para baixar agora mesmo: Compras Inteligentes & Rótulos, Meal Prep em 90 Minutos e Mapa de Fome/Saciedade com Diário de 7 Dias!",
        links: [
          { label: "Baixar PDFs gratuitos agora", href: "/materiais", primary: true },
        ],
        options: [
          { label: "Quero contratar um plano", next: "choose-plan" },
          { label: "← Todos os temas", next: "root" },
        ],
      },
      international: {
        answer:
          "Sim! Todos os formatos (Start Nutri, LC30 e LC60) são 100% online e atendem pacientes em qualquer cidade do Brasil ou no exterior, adaptando alimentos à realidade do seu país e conciliando o fuso horário.",
        links: [
          {
            label: "Combinar pelo WhatsApp Business",
            href: buildWhatsAppUrl(
              "Olá, Dra. Letícia! Moro fora do Brasil / em outra cidade e gostaria de iniciar o acompanhamento online."
            ),
            external: true,
            primary: true,
          },
          { label: "Ver planos disponíveis", href: "/#planos" },
        ],
        options: [
          { label: "Valores e pagamento", next: "prices-coupons" },
          { label: "← Todos os temas", next: "root" },
        ],
      },
      "about-leticia": {
        answer:
          "A Dra. Cynthia Letícia Serra Cabeça é Nutricionista Clínica (CRN-7 20308), Mestre e Doutora em Bioquímica pela UEM (NEPRON), com pesquisas internacionais indexadas no PubMed/ORCID, além de Cofundadora da plataforma Nutrilha.",
        links: [
          { label: "Abrir aba Quem Sou Eu", href: "/quem-sou-eu", primary: true },
          {
            label: "Currículo Lattes (CNPq)",
            href: SITE_CONFIG.lattesUrl,
            external: true,
          },
          { label: "Perfil ORCID", href: SITE_CONFIG.orcidUrl, external: true },
        ],
        options: [
          { label: "Quero saber sobre a Nutrilha", next: "nutrilha-partners" },
          { label: "← Todos os temas", next: "root" },
        ],
      },
      "nutrilha-partners": {
        answer:
          "A Dra. Letícia é Cofundadora da Nutrilha — plataforma multiplataforma de acompanhamento nutricional em desenvolvimento para nutricionistas e pacientes. Para colegas nutricionistas, parcerias, cupons corporativos ou convites acadêmicos/palestras, fale diretamente pelo formulário de contato ou WhatsApp!",
        links: [
          { label: "Abrir formulário de Contato", href: "/contato", primary: true },
          {
            label: "Falar sobre Nutrilha / Parcerias",
            href: buildWhatsAppUrl(
              "Olá, Dra. Letícia! Gostaria de conversar sobre a Nutrilha / parceria profissional."
            ),
            external: true,
          },
          {
            label: "LinkedIn da Dra. Letícia",
            href: SITE_CONFIG.linkedinUrl,
            external: true,
          },
        ],
        options: [{ label: "← Todos os temas", next: "root" }],
      },
    },
  },

  "en-US": {
    fabLabel: "Need help?",
    headerTitle: "Assistant · Dr. Letícia",
    headerSub: "Quick answers & direct links",
    resetLabel: "Restart chat",
    closeLabel: "Close assistant",
    whatsappFooter: "Prefer to message Dr. Letícia on WhatsApp?",
    whatsappDefaultMsg:
      "Hello Dr. Letícia! I used your website assistant and would like to ask a question about your plans.",
    nodes: {
      root: {
        answer:
          "Hi! I’m Dr. Letícia Cabeça’s website assistant. Choose a topic below for instant answers and direct links:",
        options: [
          { label: "1. Which plan fits me best?", next: "choose-plan" },
          {
            label: "2. Fat loss, hypertrophy, or women’s health",
            next: "clinical-goals",
          },
          {
            label: "3. Pricing, payments & promo codes",
            next: "prices-coupons",
          },
          {
            label: "4. Live video calls, scheduling & rescheduling",
            next: "live-call-schedule",
          },
          {
            label: "5. Blood work & remote body assessment",
            next: "exams-assessment",
          },
          {
            label: "6. Plan delivery, timelines & WhatsApp support",
            next: "dietsystem-sla",
          },
          { label: "7. Free downloadable PDF guides", next: "free-materials" },
          {
            label: "8. Living outside Brazil / time zones",
            next: "international",
          },
          { label: "9. Dr. Letícia’s PhD & credentials", next: "about-leticia" },
          {
            label: "10. Nutrilha platform, fellow dietitians & partnerships",
            next: "nutrilha-partners",
          },
        ],
      },
      "choose-plan": {
        answer: "Great question! Which option best matches your current needs?",
        options: [
          {
            label: "Busy schedule, no video call (Start Nutri · R$ 100)",
            next: "rec-start-nutri",
          },
          {
            label: "1 live call + 30 days WhatsApp (LC30 · R$ 200)",
            next: "rec-lc30",
          },
          {
            label: "2 live calls + 60 days full support (LC60 · R$ 360)",
            next: "rec-lc60",
          },
          { label: "← Back to all topics", next: "root" },
        ],
      },
      "rec-start-nutri": {
        answer:
          "Start Nutri (R$ 100) is your best match: 100% online asynchronous consulting. Complete the detailed questionnaire and receive your individualized plan + food swaps in your Patient Area within 5 business days.",
        links: [
          {
            label: "Enroll in Start Nutri",
            href: "/inscricao?plano=start-nutri",
            primary: true,
          },
          { label: "See Start Nutri details", href: "/#start-nutri" },
          {
            label: "Ask on WhatsApp",
            href: buildWhatsAppUrl(
              "Hello Dr. Letícia! The website assistant recommended Start Nutri (R$ 100) and I have a question."
            ),
            external: true,
          },
        ],
        options: [
          { label: "Compare with LC30 or LC60", next: "choose-plan" },
          { label: "Payments & promo codes", next: "prices-coupons" },
          { label: "← All topics", next: "root" },
        ],
      },
      "rec-lc30": {
        answer:
          "LC30 (R$ 200) includes 1 live video consultation (50–60 min), clinical investigation, photo/measurement guide, plan release in your Patient Area within 48h, and 30 days of WhatsApp support.",
        links: [
          {
            label: "Enroll in LC30",
            href: "/inscricao?plano=lc30",
            primary: true,
          },
          { label: "See LC30 details", href: "/#lc30" },
          {
            label: "Ask on WhatsApp",
            href: buildWhatsAppUrl(
              "Hello Dr. Letícia! The website assistant recommended LC30 (R$ 200) and I have a question."
            ),
            external: true,
          },
        ],
        options: [
          { label: "See 60-day program (LC60)", next: "rec-lc60" },
          { label: "How do live calls work?", next: "live-call-schedule" },
          { label: "← All topics", next: "root" },
        ],
      },
      "rec-lc60": {
        answer:
          "LC60 (R$ 360) is our most complete program: 2 live video calls (initial + 30-day review), 30/60-day progress tracking, a full meal-plan update, and 60 days of direct WhatsApp support.",
        links: [
          {
            label: "Enroll in LC60",
            href: "/inscricao?plano=lc60",
            primary: true,
          },
          { label: "See LC60 details", href: "/#lc60" },
          {
            label: "Ask on WhatsApp",
            href: buildWhatsAppUrl(
              "Hello Dr. Letícia! The website assistant recommended LC60 (R$ 360) and I have a question."
            ),
            external: true,
          },
        ],
        options: [
          { label: "Labs & remote assessment", next: "exams-assessment" },
          { label: "Payments & promo codes", next: "prices-coupons" },
          { label: "← All topics", next: "root" },
        ],
      },
      "clinical-goals": {
        answer:
          "Yes! Dr. Letícia specializes in sustainable fat loss, hypertrophy/body composition, women’s health, and metabolic clinical investigation — always evidence-based and free from extreme restriction. For complex symptoms or lab review, LC30 or LC60 is recommended.",
        links: [
          { label: "Explore clinical pillars", href: "/quem-sou-eu", primary: true },
          { label: "Compare plans", href: "/#planos" },
        ],
        options: [
          { label: "Help me choose a plan", next: "choose-plan" },
          { label: "Do I need blood work first?", next: "exams-assessment" },
          { label: "← All topics", next: "root" },
        ],
      },
      "prices-coupons": {
        answer:
          "Official rates (billed in BRL via Asaas): Start Nutri (R$ 100), LC30 (R$ 200), and LC60 (R$ 360). Enter any partner promo code during enrollment to apply your discount automatically.",
        links: [
          { label: "Go to Registration", href: "/inscricao", primary: true },
          { label: "Compare all 3 plans", href: "/#planos" },
        ],
        options: [
          { label: "Help me pick a plan", next: "choose-plan" },
          { label: "Plan delivery & turnaround", next: "dietsystem-sla" },
          { label: "← All topics", next: "root" },
        ],
      },
      "live-call-schedule": {
        answer:
          "LC30 and LC60 live video consultations last 50–60 minutes. After payment confirmation, you choose your preferred time slot and receive your meeting link. Need to reschedule? Just message ahead on WhatsApp.",
        links: [
          { label: "Enroll in LC30 or LC60", href: "/inscricao?plano=lc30", primary: true },
          {
            label: "Check availability on WhatsApp",
            href: buildWhatsAppUrl(
              "Hello Dr. Letícia! I would like to check available times for an online consultation."
            ),
            external: true,
          },
        ],
        options: [
          { label: "Labs & remote assessment", next: "exams-assessment" },
          { label: "← All topics", next: "root" },
        ],
      },
      "exams-assessment": {
        answer:
          "Recent blood work is optional to begin! If you already have recent labs, you can share them for analysis. For remote body tracking (LC30 & LC60), you receive our Official Photo & Body-Measurement Guide.",
        links: [
          { label: "See Resources page", href: "/materiais", primary: true },
          { label: "Explore LC30 & LC60", href: "/#lc30" },
        ],
        options: [{ label: "← All topics", next: "root" }],
      },
      "dietsystem-sla": {
        answer:
          "All plans are released in your Patient Area with meal schedules, food swaps, and guides. Turnaround: up to 5 business days (Start Nutri) or 48h after your live call (LC30/LC60), plus 30 or 60 days of WhatsApp support on LC30/LC60.",
        links: [
          { label: "Patient Portal", href: "/paciente", primary: true },
          { label: "Start registration", href: "/inscricao" },
        ],
        options: [
          { label: "Free PDF guides", next: "free-materials" },
          { label: "← All topics", next: "root" },
        ],
      },
      "free-materials": {
        answer:
          "On our Resources page, you can instantly unlock and download 3 full multi-page PDF guides: Smart Grocery Handbook, 90-Minute Meal-Prep Playbook, and Hunger/Satiety Workbook with a 7-Day Log!",
        links: [
          { label: "Download free PDFs now", href: "/materiais", primary: true },
        ],
        options: [{ label: "← All topics", next: "root" }],
      },
      international: {
        answer:
          "Yes! All plans are 100% online and available worldwide, tailored to local grocery options and your time zone.",
        links: [
          {
            label: "Chat on WhatsApp Business",
            href: buildWhatsAppUrl(
              "Hello Dr. Letícia! I live outside Brazil and would like to start online nutrition care."
            ),
            external: true,
            primary: true,
          },
        ],
        options: [{ label: "← All topics", next: "root" }],
      },
      "about-leticia": {
        answer:
          "Dr. Cynthia Letícia Serra Cabeça is a Clinical Dietitian (CRN-7 20308), MSc & PhD in Biochemistry (UEM, Brazil) with PubMed/ORCID indexed publications, and Co-founder of Nutrilha.",
        links: [
          { label: "Open About Me page", href: "/quem-sou-eu", primary: true },
          { label: "ORCID profile", href: SITE_CONFIG.orcidUrl, external: true },
          { label: "Lattes CV", href: SITE_CONFIG.lattesUrl, external: true },
        ],
        options: [{ label: "← All topics", next: "root" }],
      },
      "nutrilha-partners": {
        answer:
          "Dr. Letícia is Co-founder of Nutrilha — an upcoming cross-platform SaaS for dietitians and clients. For fellow nutritionists, corporate coupons, speaking invitations, or partnerships, reach out via Contact or WhatsApp!",
        links: [
          { label: "Open Contact form", href: "/contato", primary: true },
          {
            label: "Message about Nutrilha / Partnerships",
            href: buildWhatsAppUrl(
              "Hello Dr. Letícia! I would like to connect regarding Nutrilha / professional collaboration."
            ),
            external: true,
          },
          { label: "LinkedIn", href: SITE_CONFIG.linkedinUrl, external: true },
        ],
        options: [{ label: "← All topics", next: "root" }],
      },
    },
  },

  "es-ES": {
    fabLabel: "¿Tienes dudas?",
    headerTitle: "Asistente · Dra. Letícia",
    headerSub: "Respuestas rápidas y enlaces directos",
    resetLabel: "Reiniciar chat",
    closeLabel: "Cerrar asistente",
    whatsappFooter: "¿Prefieres hablar por WhatsApp Business?",
    whatsappDefaultMsg:
      "¡Hola, Dra. Letícia! He consultado el asistente de tu web y me gustaría resolver una duda sobre los planes.",
    nodes: {
      root: {
        answer:
          "¡Hola! Soy el asistente de la web de la Dra. Letícia Cabeça. Elige un tema para ver respuestas rápidas y enlaces directos:",
        options: [
          { label: "1. ¿Qué plan encaja mejor conmigo?", next: "choose-plan" },
          {
            label: "2. Pérdida de peso, hipertrofia o salud femenina",
            next: "clinical-goals",
          },
          {
            label: "3. Precios, pago y cupones de descuento",
            next: "prices-coupons",
          },
          {
            label: "4. Videollamada, horarios y reprogramación",
            next: "live-call-schedule",
          },
          {
            label: "5. Analíticas y valoración física online",
            next: "exams-assessment",
          },
          {
            label: "6. Entrega del plan, plazos y soporte WhatsApp",
            next: "dietsystem-sla",
          },
          { label: "7. Guías gratuitas en PDF", next: "free-materials" },
          {
            label: "8. Vivo en España o fuera de Brasil",
            next: "international",
          },
          {
            label: "9. Formación, Doctorado y credenciales",
            next: "about-leticia",
          },
          {
            label: "10. Nutrilha, nutricionistas y colaboraciones",
            next: "nutrilha-partners",
          },
        ],
      },
      "choose-plan": {
        answer: "¡Buena pregunta! ¿Cuál de estas opciones encaja mejor contigo?",
        options: [
          {
            label: "Agenda apretada, sin videollamada (Start Nutri · R$ 100)",
            next: "rec-start-nutri",
          },
          {
            label: "1 consulta en directo + 30 días WhatsApp (LC30 · R$ 200)",
            next: "rec-lc30",
          },
          {
            label: "2 consultas + 60 días de soporte (LC60 · R$ 360)",
            next: "rec-lc60",
          },
          { label: "← Volver a todos los temas", next: "root" },
        ],
      },
      "rec-start-nutri": {
        answer:
          "Start Nutri (R$ 100) es ideal para ti: asesoría 100% online y asíncrona. Rellenas el cuestionario detallado y recibes tu plan + equivalencias en tu Área de Paciente en hasta 5 días laborables.",
        links: [
          {
            label: "Inscribirme en Start Nutri",
            href: "/inscricao?plano=start-nutri",
            primary: true,
          },
          { label: "Ver detalles de Start Nutri", href: "/#start-nutri" },
          {
            label: "Consultar por WhatsApp",
            href: buildWhatsAppUrl(
              "¡Hola, Dra. Letícia! El asistente me ha recomendado Start Nutri (R$ 100) y tengo una duda."
            ),
            external: true,
          },
        ],
        options: [
          { label: "Comparar con LC30 o LC60", next: "choose-plan" },
          { label: "← Todos los temas", next: "root" },
        ],
      },
      "rec-lc30": {
        answer:
          "LC30 (R$ 200) incluye 1 consulta en directo por videollamada (50–60 min), valoración clínica profunda, guía de fotos/medidas, plan en tu Área de Paciente en 48h y 30 días de soporte por WhatsApp.",
        links: [
          {
            label: "Inscribirme en LC30",
            href: "/inscricao?plano=lc30",
            primary: true,
          },
          { label: "Ver detalles de LC30", href: "/#lc30" },
          {
            label: "Consultar por WhatsApp",
            href: buildWhatsAppUrl(
              "¡Hola, Dra. Letícia! El asistente me ha recomendado LC30 (R$ 200) y tengo una duda."
            ),
            external: true,
          },
        ],
        options: [
          { label: "Ver opción bimestral (LC60)", next: "rec-lc60" },
          { label: "← Todos los temas", next: "root" },
        ],
      },
      "rec-lc60": {
        answer:
          "LC60 (R$ 360) es el seguimiento más completo: 2 consultas online en directo (inicial + revisión a los 30 días), control evolutivo, actualización del plan y 60 días de soporte por WhatsApp.",
        links: [
          {
            label: "Inscribirme en LC60",
            href: "/inscricao?plano=lc60",
            primary: true,
          },
          { label: "Ver detalles de LC60", href: "/#lc60" },
          {
            label: "Consultar por WhatsApp",
            href: buildWhatsAppUrl(
              "¡Hola, Dra. Letícia! El asistente me ha recomendado LC60 (R$ 360) y tengo una duda."
            ),
            external: true,
          },
        ],
        options: [{ label: "← Todos los temas", next: "root" }],
      },
      "clinical-goals": {
        answer:
          "¡Sí! La Dra. Letícia trabaja pérdida de peso sostenible, hipertrofia, salud de la mujer e investigación clínica metabólica — siempre con base científica y sin dietas extremas.",
        links: [
          { label: "Ver áreas clínicas", href: "/quem-sou-eu", primary: true },
          { label: "Comparar planes", href: "/#planos" },
        ],
        options: [{ label: "← Todos los temas", next: "root" }],
      },
      "prices-coupons": {
        answer:
          "Tarifas oficiales (en BRL vía Asaas): Start Nutri (R$ 100), LC30 (R$ 200) y LC60 (R$ 360). Si dispones de cupón promocional, aplícalo directamente en la inscripción.",
        links: [
          { label: "Ir a Inscripción", href: "/inscricao", primary: true },
          { label: "Comparar planes", href: "/#planos" },
        ],
        options: [{ label: "← Todos los temas", next: "root" }],
      },
      "live-call-schedule": {
        answer:
          "Las videollamadas de LC30 y LC60 duran 50–60 minutos. Tras confirmar el pago eliges el mejor horario en la agenda y recibes tu enlace. Si necesitas reprogramar, solo avisa con antelación por WhatsApp.",
        links: [
          { label: "Inscribirme en LC30 o LC60", href: "/inscricao?plano=lc30", primary: true },
          {
            label: "Consultar horarios en WhatsApp",
            href: buildWhatsAppUrl(
              "¡Hola, Dra. Letícia! Me gustaría consultar los horarios disponibles para consulta online."
            ),
            external: true,
          },
        ],
        options: [{ label: "← Todos los temas", next: "root" }],
      },
      "exams-assessment": {
        answer:
          "No es obligatorio tener analíticas previas para empezar. Si tienes análisis recientes puedes compartirlos, y en LC30/LC60 recibirás nuestra Guía Oficial de Valoración Física por Fotos y Medidas.",
        links: [
          { label: "Ver Recursos", href: "/materiais", primary: true },
        ],
        options: [{ label: "← Todos los temas", next: "root" }],
      },
      "dietsystem-sla": {
        answer:
          "Todos los planes se publican en tu Área de Paciente con menú, equivalencias y guías. Plazos: hasta 5 días laborables (Start Nutri) o 48h tras la consulta (LC30/LC60), con 30 o 60 días de soporte por WhatsApp.",
        links: [
          { label: "Área de Paciente", href: "/paciente", primary: true },
          { label: "Iniciar inscripción", href: "/inscricao" },
        ],
        options: [{ label: "← Todos los temas", next: "root" }],
      },
      "free-materials": {
        answer:
          "En Recursos tienes 3 guías gratuitas completas en PDF listas para descargar ahora mismo: Compra Inteligente y Etiquetas, Meal Prep en 90 Minutos y Cuaderno de Hambre/Saciedad con Diario de 7 Días.",
        links: [
          { label: "Descargar PDFs gratuitos", href: "/materiais", primary: true },
        ],
        options: [{ label: "← Todos los temas", next: "root" }],
      },
      international: {
        answer:
          "¡Sí! Los 3 formatos son 100% online y funcionan desde España o cualquier país, adaptando los alimentos locales y el huso horario.",
        links: [
          {
            label: "Escribir por WhatsApp Business",
            href: buildWhatsAppUrl(
              "¡Hola, Dra. Letícia! Vivo fuera de Brasil y quiero empezar seguimiento nutricional online."
            ),
            external: true,
            primary: true,
          },
        ],
        options: [{ label: "← Todos los temas", next: "root" }],
      },
      "about-leticia": {
        answer:
          "La Dra. Cynthia Letícia Serra Cabeça es Dietista-Nutricionista Clínica (CRN-7 20308), Máster y Doctora en Bioquímica (UEM, Brasil), con publicaciones en PubMed/ORCID y Cofundadora de Nutrilha.",
        links: [
          { label: "Abrir Sobre mí", href: "/quem-sou-eu", primary: true },
          { label: "ORCID", href: SITE_CONFIG.orcidUrl, external: true },
          { label: "Lattes", href: SITE_CONFIG.lattesUrl, external: true },
        ],
        options: [{ label: "← Todos los temas", next: "root" }],
      },
      "nutrilha-partners": {
        answer:
          "La Dra. Letícia es Cofundadora de Nutrilha, plataforma para nutricionistas y pacientes. Para compañeros profesionales, colaboraciones o conferencias, escríbenos por el formulario de Contacto o WhatsApp.",
        links: [
          { label: "Abrir Contacto", href: "/contato", primary: true },
          {
            label: "Hablar sobre Nutrilha / Colaboraciones",
            href: buildWhatsAppUrl(
              "¡Hola, Dra. Letícia! Me gustaría hablar sobre Nutrilha o una colaboración profesional."
            ),
            external: true,
          },
        ],
        options: [{ label: "← Todos los temas", next: "root" }],
      },
    },
  },
};

interface HistoryEntry {
  id: number;
  role: "user" | "bot";
  text: string;
  links?: ChatActionLink[];
}

export function HelpChatbot() {
  const pathname = usePathname();
  // No painel da nutricionista o botão flutuante cobria ações da tela.
  if (pathname?.startsWith("/admin")) return null;
  return <HelpChatbotWidget />;
}

function HelpChatbotWidget() {
  const { locale } = useLanguage();
  const ui = CHAT_CONTENT[locale];

  const [open, setOpen] = useState(false);
  const [currentNodeId, setCurrentNodeId] = useState<NodeId>("root");
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  // Enquanto "digita", mostra três pontinhos antes da resposta (só visual).
  const [typing, setTyping] = useState(false);
  const typingTimer = useRef<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const stopTyping = () => {
    if (typingTimer.current) window.clearTimeout(typingTimer.current);
    typingTimer.current = null;
    setTyping(false);
  };

  useEffect(() => () => {
    if (typingTimer.current) window.clearTimeout(typingTimer.current);
  }, []);

  useEffect(() => {
    stopTyping();
    setCurrentNodeId("root");
    setHistory([
      {
        id: 1,
        role: "bot",
        text: CHAT_CONTENT[locale].nodes.root.answer,
      },
    ]);
  }, [locale]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history, open, typing]);

  const currentNode = ui.nodes[currentNodeId];

  const handleSelectOption = (opt: ChatOption) => {
    if (typing) return;
    const nextNode = ui.nodes[opt.next];
    const now = Date.now();
    const answer: HistoryEntry = {
      id: now + 1,
      role: "bot",
      text: nextNode.answer,
      links: nextNode.links,
    };
    setHistory((prev) => [...prev, { id: now, role: "user", text: opt.label }]);

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setCurrentNodeId(opt.next);
      setHistory((prev) => [...prev, answer]);
      return;
    }
    setTyping(true);
    typingTimer.current = window.setTimeout(() => {
      typingTimer.current = null;
      setTyping(false);
      setCurrentNodeId(opt.next);
      setHistory((prev) => [...prev, answer]);
    }, 650);
  };

  const handleReset = () => {
    stopTyping();
    setCurrentNodeId("root");
    setHistory([{ id: Date.now(), role: "bot", text: ui.nodes.root.answer }]);
  };

  return (
    <div data-site-chat className="fixed bottom-4 right-4 z-50 sm:bottom-6 sm:right-6">
      {open && (
        <div
          role="dialog"
          aria-label={ui.headerTitle}
          className="fx-chat-pop mb-3 flex max-h-[min(80vh,620px)] w-[min(calc(100vw-2rem),400px)] flex-col overflow-hidden rounded-[26px] border border-wine-900/15 bg-white shadow-[0_28px_70px_-20px_rgba(45,2,14,0.45)]"
        >
          <div className="bg-wine-editorial flex items-center justify-between gap-3 px-5 py-4 text-cream-50">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cream-50/95 p-1">
                <LCMonogram tone="wine" weight={12} className="h-6 w-8" />
              </span>
              <div>
                <p className="font-display text-lg font-semibold leading-tight text-cream-50">
                  {ui.headerTitle}
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 font-sans text-[10px] text-cream-200/85">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  {ui.headerSub}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleReset}
                title={ui.resetLabel}
                aria-label={ui.resetLabel}
                className="rounded-full p-2 text-cream-200/85 transition-colors hover:bg-white/10 hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={ui.closeLabel}
                className="rounded-full p-2 text-cream-200/85 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
          </div>

          <div
            ref={scrollRef}
            className="flex-1 space-y-3.5 overflow-y-auto bg-cream-50/75 px-4 py-4"
          >
            {history.map((msg) => (
              <div
                key={msg.id}
                className={cn(
                  "flex flex-col",
                  msg.role === "user"
                    ? "fx-chat-msg-user items-end"
                    : "fx-chat-msg-bot items-start"
                )}
              >
                <div
                  className={cn(
                    "max-w-[90%] rounded-2xl px-4 py-3 text-[13px] leading-relaxed shadow-xs",
                    msg.role === "user"
                      ? "rounded-br-sm bg-wine-900 text-cream-50"
                      : "rounded-bl-sm border border-cream-300/70 bg-white text-ink-900"
                  )}
                >
                  {msg.text}
                </div>

                {msg.links && msg.links.length > 0 && (
                  <div className="mt-2 flex max-w-[92%] flex-wrap gap-1.5">
                    {msg.links.map((link) =>
                      link.external ? (
                        <a
                          key={link.label}
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-sans text-[11px] font-semibold transition",
                            link.primary
                              ? "bg-wine-900 text-cream-50 hover:bg-wine-800"
                              : "border border-wine-900/25 bg-white text-wine-900 hover:bg-cream-200"
                          )}
                        >
                          {link.label}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <Link
                          key={link.label}
                          href={link.href}
                          onClick={() => setOpen(false)}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-sans text-[11px] font-semibold transition",
                            link.primary
                              ? "bg-wine-900 text-cream-50 hover:bg-wine-800"
                              : "border border-wine-900/25 bg-white text-wine-900 hover:bg-cream-200"
                          )}
                        >
                          {link.label}
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      )
                    )}
                  </div>
                )}
              </div>
            ))}

            {typing && (
              <div className="fx-chat-msg-bot flex items-start">
                <div
                  className="fx-chat-dots flex items-center gap-1 rounded-2xl rounded-bl-sm border border-cream-300/70 bg-white px-4 py-3.5 shadow-xs"
                  role="status"
                  aria-label={locale === "en-US" ? "Typing…" : locale === "es-ES" ? "Escribiendo…" : "Digitando…"}
                >
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            )}

            <div className={cn("flex flex-col gap-1.5 pt-1", typing && "hidden")}>
              {currentNode.options.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => handleSelectOption(opt)}
                  className="w-full rounded-2xl border border-wine-900/18 bg-white px-3.5 py-2.5 text-left font-sans text-xs font-medium text-wine-900 transition hover:border-wine-900 hover:bg-cream-200/70"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-cream-200 bg-white px-4 py-3">
            <a
              href={buildWhatsAppUrl(ui.whatsappDefaultMsg)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-full bg-cream-100 px-4 py-2 font-sans text-[11px] font-semibold text-wine-900 transition-colors hover:bg-wine-900 hover:text-cream-50"
            >
              <MessageCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{ui.whatsappFooter}</span>
            </a>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? ui.closeLabel : ui.fabLabel}
        className="group ml-auto flex items-center gap-2.5 rounded-full bg-wine-900 py-3 pl-4 pr-5 font-sans text-xs font-semibold tracking-[0.06em] text-cream-50 shadow-[0_14px_34px_-10px_rgba(90,5,29,0.65)] ring-2 ring-cream-50/85 transition duration-300 hover:-translate-y-0.5 hover:bg-wine-800"
      >
        {open ? (
          <X className="h-4.5 w-4.5" />
        ) : (
          <MessageCircleQuestion className="h-4.5 w-4.5 text-cream-200 transition-transform duration-300 group-hover:scale-110" />
        )}
        <span>{ui.fabLabel}</span>
      </button>
    </div>
  );
}
