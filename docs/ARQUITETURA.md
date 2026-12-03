# Arquitetura do Sistema — Dra. Letícia Cabeça

## 1. Visão Geral
Aplicação web dinâmica e independente para a **Dra. Letícia Cabeça** (*Nutricionista | Doutora em Bioquímica*), construída com foco em:
- Conversão rápida no celular (link na bio do Instagram / WhatsApp)
- Automação de ponta a ponta (inscrição → cupom → pagamento Asaas → questionário de saúde → agendamento → entrega no DietSystem)
- **Custo fixo mensal R$ 0,00** na fase inicial (apenas taxas por venda paga no Asaas)

---

## 2. Stack Gratuita (Uso Comercial)

| Camada | Tecnologia | Função |
| :--- | :--- | :--- |
| Frontend & APIs | Next.js 15 (App Router + TypeScript) + Tailwind CSS v4 | Site público, Área do Paciente, Painel Admin e Route Handlers (Webhooks/Checkout) |
| Hospedagem | Cloudflare Workers / Pages (via OpenNext) | Deploy comercial gratuito, SSL e CDN global |
| Banco, Auth & Storage | Supabase (PostgreSQL + RLS + Storage) | Dados relacionais, autenticação de pacientes/admin e PDFs de materiais |
| Pagamentos | Asaas API v3 | Pix (QR Code/copia-e-cola), Cartão parcelado, Webhooks idempotentes e Sandbox |
| Agendamento | Cal.com Free | Agenda sincronizada com Google Calendar + link automático do Google Meet (LC30/LC60) |
| E-mails | Resend Free | Confirmação de inscrição/pagamento, aviso de questionário e envio de materiais |

---

## 3. Fluxos Principais

### 3.1 Inscrição, Cupons e Pagamento (Asaas)
1. Paciente acessa `/inscricao` (ou clica em um plano na Home).
2. Preenche os dados obrigatórios do formulário atual (`E-mail`, aceite `LGPD`, `Nome completo`, `CPF`, `Data de nascimento`, `WhatsApp com DDD`, `Cidade/Estado`, `Gênero`).
3. Escolhe o plano (`Start Nutri` R$ 100 | `LC30` R$ 200 | `LC60` R$ 360) e opcionalmente aplica um cupom (`GB` 10% em todos, `EXPONT` 10% no Start Nutri, ou qualquer cupom ativo criado no Admin).
4. O backend valida o cupom via `service_role`, calcula o valor final, cria/atualiza o cliente no **Asaas**, cria a cobrança (`PIX` ou `CREDIT_CARD`) e grava o pedido em `public.orders`.
5. Quando o Asaas confirma (`PAYMENT_CONFIRMED` / `PAYMENT_RECEIVED`), o webhook `/api/webhooks/asaas`:
   - Valida o token `asaas-access-token`
   - Registra idempotência em `public.webhook_events`
   - Atualiza `orders.payment_status` e `orders.clinical_status`
   - Cria o registro inicial em `public.anamnesis_forms` e (para LC30/LC60) os slots em `public.appointments` (1 para LC30, 2 para LC60)
   - Envia e-mail de confirmação com acesso à Área do Paciente (`/paciente`)

### 3.2 Questionário de Saúde e Agendamento
- **Start Nutri:** ao enviar o questionário em `/paciente`, o sistema calcula automaticamente o prazo de **5 dias úteis** (`delivery_due_at`) e notifica a Dra. Letícia.
- **LC30 / LC60:** libera o embed do **Cal.com** com metadados (`order_id`, `consultation_number`) e o webhook `/api/webhooks/calcom` salva data/hora + link do Google Meet automaticamente.

### 3.3 Materiais e Captura de Leads
- **Materiais gratuitos (`/materiais`):** o visitante informa Nome, E-mail e WhatsApp (gravado em `public.leads`) e recebe o download imediato do PDF.
- **Materiais exclusivos:** protegidos por URL assinada no Supabase Storage, liberados apenas para pacientes com pedido pago compatível.

### 3.4 Painel Administrativo (`/admin`)
- Acesso exclusivo a usuários com `profiles.role = 'admin'` (enforced por RLS + trigger `prevent_role_escalation`).
- Gestão de pedidos/entregas no DietSystem, leitura/impressão de anamneses, edição de planos/preços, criação de cupons, upload de materiais e exportação CSV de leads.

### 3.5 Assistente Interativo "Tire suas dúvidas" (Chatbot Guiado — Fase 2)
- Botão flutuante elegante no canto inferior direito (**"Tire suas dúvidas"**) com janela de conversa limpa na paleta bordô/creme.
- **Funcionamento com custo R$ 0/mês (árvore de decisões + respostas automáticas):**
  - Ajuda o visitante a escolher entre **Start Nutri (R$ 100)**, **LC30 (R$ 200)** e **LC60 (R$ 360)** com perguntas rápidas sobre rotina e objetivo.
  - Explica prazos (5 dias úteis / 48h), funcionamento do **DietSystem**, aplicação de cupons de desconto, exames e atendimento internacional.
  - Entrega **botões/links integrados** direto dentro do chat (ex.: *"Ir para inscrição do LC30"*, *"Ver página Quem Sou Eu"*, *"Ver materiais gratuitos"*).
  - **Transbordo inteligente para WhatsApp Business** (`+55 91 8112-4178`) já levando no texto o resumo do assunto escolhido no chat.
  - 100% integrado ao sistema multilíngue (**PT-BR**, **EN-US** e **ES-ES**).

---

## 4. Segurança e LGPD
- **RLS DENY ALL** habilitado em todas as 10 tabelas (`supabase/migrations/0001_initial_schema.sql`).
- Consentimento LGPD registrado com timestamp, versão do termo e IP em `profiles`.
- Chaves privadas (`SUPABASE_SERVICE_ROLE_KEY`, `ASAAS_API_KEY`, `ASAAS_WEBHOOK_TOKEN`) restritas ao server-side e nunca expostas ao cliente.
