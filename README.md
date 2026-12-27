# Dra. Letícia Cabeça — Site & Plataforma Clínica

Web App completo e independente da **Dra. Letícia Cabeça** (*Nutricionista | Doutora em Bioquímica*), construído com stack **100% gratuita (R$ 0/mês de custo fixo)**:

- **Frontend + APIs/Webhooks:** Next.js 15 (App Router + TypeScript) + Tailwind CSS v4
- **Banco de Dados, Auth e Storage:** Supabase (PostgreSQL + Row Level Security)
- **Pagamentos:** Asaas API (Pix, Cartão, cupons dinâmicos e webhooks)
- **Agendamento (LC30 / LC60):** Cal.com Free (Google Calendar + Google Meet)
- **E-mails Transacionais:** Resend Free
- **Hospedagem:** Cloudflare Workers / Pages (uso comercial no plano gratuito)

---

## Como Rodar Localmente

```bash
cd web
cp .env.example .env.local
npm install
npm run dev
```

Abra `http://localhost:3000`. Mesmo sem preencher as chaves do `.env.local`, o site já carrega com o catálogo completo dos planos (`Start Nutri`, `LC30`, `LC60`) e fotos otimizadas em WebP.

## Publicar Preview no GitHub Pages (automático)

> **Importante:** crie o repositório Git **dentro da pasta `web/`** (não na pasta pai `Site Leticia Cabeça/`) para não enviar as fotos brutas de `Contexto/` nem o `Formulario.pdf`.

1. Crie um repositório no GitHub (ex.: `site-leticia-cabeca`).
2. Na pasta `web/`, inicialize e envie o código:
   ```powershell
   git init
   git add .
   git commit -m "Versão inicial do site da Dra. Letícia Cabeça"
   git branch -M main
   git remote add origin https://github.com/SEU_USUARIO/site-leticia-cabeca.git
   git push -u origin main
   ```
3. No GitHub, abra **Settings → Pages → Build and deployment → Source** e selecione **GitHub Actions**.
4. O workflow `.github/workflows/deploy-gh-pages.yml` roda automaticamente e publica o site com todas as imagens e rotas funcionando. A cada novo `git push`, o preview da Dra. Letícia atualiza sozinho em ~1 minuto!

## Testes automáticos (Playwright + acessibilidade)

Os testes ponta a ponta ficam em `e2e/` e simulam uma pessoa usando o site:

| Arquivo | O que verifica |
| --- | --- |
| `menu.spec.ts` | Menu do computador e do celular, logo, Login, troca de idioma (PT/EN/ES) |
| `layout.spec.ts` | Nenhuma página fica mais larga que a tela do celular e o botão do chatbot aparece inteiro |
| `formularios.spec.ts` | Contato (LGPD, e-mail inválido, envio e WhatsApp) e Inscrição (CPF, cupons) |
| `chatbot.spec.ts` | Assistente "Tire suas dúvidas": temas, reiniciar, WhatsApp, link para Materiais |
| `materiais.spec.ts` | Cadastro para liberar o material, download de um PDF válido, filtros |
| `paciente.spec.ts` | Área do Paciente em Modo Demonstração: abas, planos, PDF da dieta, agendar/cancelar consulta |
| `acessibilidade.spec.ts` | axe-core (WCAG 2.1 A/AA) em todas as páginas e nos estados abertos (menu, chatbot, janela de material, abas do paciente) |

Tudo roda em Chrome de computador e em um celular (Pixel 7), contra o build de produção sem chaves e com `NEXT_PUBLIC_DEMO_MODE=true` (o próprio teste liga isso), então nenhum dado real é gravado.

```bash
npx playwright install chromium   # só na primeira vez
npm run test:e2e                  # constrói o site e roda todos os testes
npm run test:e2e:ui               # modo visual, para ver cada passo
```

No GitHub, o workflow `.github/workflows/e2e.yml` roda os testes a cada commit e em cada pull request. Se algo falhar, o relatório com capturas de tela fica em **Actions → (execução) → Artifacts → playwright-report**.

## Banco de Dados (Supabase)

1. Crie um projeto gratuito exclusivo para a Dra. Letícia em [supabase.com](https://supabase.com).
2. No **SQL Editor** do Supabase, execute os arquivos na ordem:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_fase2_leads_and_materials.sql`
   - `supabase/migrations/0003_fase3_checkout_and_coupons.sql`
   - `supabase/migrations/0004_fase4_anamnesis_and_calcom.sql`
   - `supabase/migrations/0005_fase4b_dossier_and_storage.sql`
   - `supabase/migrations/0006_fase5_invoices_diet_calendar_security.sql`
   - `supabase/migrations/0007_seguranca_perfil.sql`
   - `supabase/migrations/0008_admin_management_and_finance.sql`
   - `supabase/migrations/0009_unicidade_e_integridade_clientes.sql`
   - `supabase/migrations/0010_privacidade_site_settings.sql`
   - `supabase/migrations/0011_consulta_avulsa.sql`
   - `supabase/migrations/0012_endurece_funcoes.sql`
   - `supabase/migrations/0014_perfil_do_paciente.sql`
3. Copie `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY` para o `.env.local`.

## Pagamentos e Webhook (Asaas API v3)

1. No painel da **Asaas** (Sandbox para testes ou Produção), gere uma chave de API e coloque em `ASAAS_API_KEY` no `.env.local` (com `ASAAS_ENVIRONMENT=sandbox` ou `production`).
2. Defina uma senha longa aleatória em `ASAAS_WEBHOOK_TOKEN`.
3. Em **Integrações → Webhooks** na Asaas, cadastre a URL `https://SEU_DOMINIO/api/webhooks/asaas`, selecione os eventos `PAYMENT_CONFIRMED`, `PAYMENT_RECEIVED`, `PAYMENT_OVERDUE`, `PAYMENT_REFUNDED` e `PAYMENT_DELETED`, e configure o token de autenticação (`asaas-access-token`) com o mesmo valor de `ASAAS_WEBHOOK_TOKEN`.
4. Sem essas chaves preenchidas, o `/inscricao` e a `/paciente` operam automaticamente em **Modo Demonstração** (com validação real de CPF, cupons fictícios, e pré-visualização completa da Área do Paciente).

## Agendamento de Consultas e Webhook (Cal.com + Google Meet)

1. Crie uma conta gratuita em [cal.com](https://cal.com) conectada ao Google Calendar / Google Meet da Dra. Letícia.
2. Crie dois tipos de evento (50–60 min) e coloque as URLs em `NEXT_PUBLIC_CAL_LC30_URL` e `NEXT_PUBLIC_CAL_LC60_URL` no `.env.local`, ou cole os links em **Agenda e regras** no painel (se os dois existirem, vale o do servidor).
3. Em **Settings → Developer → Webhooks** no Cal.com, cadastre `https://SEU_DOMINIO/api/webhooks/calcom`, selecione `BOOKING_CREATED`, `BOOKING_RESCHEDULED`, `BOOKING_CANCELLED` e `MEETING_ENDED`, e configure o **Secret** com o mesmo valor de `CAL_WEBHOOK_SECRET`.
   Este passo é obrigatório: sem ele a reserva existe no Cal.com, mas não aparece no painel nem para a paciente.
4. Sem essas URLs, a paciente combina o horário pelo WhatsApp e a Dra. Letícia marca a consulta em **Agenda e regras**. O calendário simulado só aparece no Modo Demonstração (sem Supabase).

## Identidade Visual Extraída do PDF Oficial

- **Bordô / Vinho Primário:** `#5A051D` (escuro `#3A0211`)
- **Creme Card:** `#F2E5D3`
- **Off-white Quente:** `#FBF2EB`
- **Tipografia:** `Cormorant Garamond` (Display), `Lora` (Corpo), `Alice` (Editorial), `Montserrat` (Labels/Uppercase)

## Fases do Projeto

- [x] **Fase 1:** Identidade visual editorial, curadoria/otimização das fotos (WebP leve), estrutura Next.js + exportação GitHub Pages, Home + **Quem Sou Eu** (Lattes, ORCID, LinkedIn, CRN-7 20308 e Cofundadora da Nutrilha), canais oficiais conectados, tradução completa (**PT-BR**, **EN-US**, **ES-ES**) + schema SQL/RLS completo.
- [x] **Fase 2:** Páginas dinâmicas de Materiais (filtros, modal de captura de leads com LGPD + guia formatado para download/PDF), formulário real de Contato gravando em `public.leads` (+ envio para WhatsApp) e **Botão flutuante "Tire suas dúvidas" (Chatbot guiado trilíngue com links integrados)** + migration `0002_fase2_leads_and_materials.sql`.
- [x] **Fase 3:** Formulário completo de inscrição (`/inscricao`) com validação matemática de CPF, termo LGPD, cupons dinâmicos, APIs de Checkout Asaas (Pix QR Code / Cartão + Webhook idempotente `/api/webhooks/asaas`), Supabase Auth (Magic Link e Senha) e Área do Paciente (`/paciente`) + migration `0003_fase3_checkout_and_coupons.sql`.
- [x] **Fase 4:** Questionário de Saúde / Anamnese clínica em 6 etapas obrigatórias + upload de **Fotos Corporais (Frente/Lateral/Costas) para análise assistida por IA (Gemini Vision)** e **Exames**, motor completo de cálculos estilo **DietSystem** (IMC, TMB Mifflin/Harris/Katch, GET/TDEE, Macros, Hidratação, % Gordura US Navy/Deurenberg, Massa Magra/Gorda, RCQ, RCE, Idade Metabólica, Score de Hábitos), exportação da **Pasta Completa do Paciente (.ZIP)** + Relatório PDF + Agendamento **Cal.com** (`/api/webhooks/calcom`) + migrations `0004` e `0005`.
- [x] **Fase 5:** Login unificado (`/entrar` para pacientes e Dra. Letícia com troca de login/senha), Consultório Completo (`/admin`: gestão de Pacientes com adicionar/excluir, Financeiro & Faturamento + Faturas em 2 Etapas + CSV, Editor de Dieta/Compras/Comentários em Tempo Real, criação/gestão de Materiais sincronizada com `/materiais`, Agenda exclusiva Google Meet/Calendar, Cupons e Minha Conta/Senha), PDFs oficiais com **Logo LC + Gráficos + Fotos + Lista Numerada Chave:Valor**, E-mails Resend, Keep-Alive Supabase e blindagem OWASP/RLS (`0006`–`0008`).

## Segurança & Deploy Final na Cloudflare (Produção R$ 0/mês)

**Publicar o site completo (com checkout, webhooks e anamnese):** o GitHub Pages só serve as páginas; as APIs precisam do Cloudflare Workers.

1. Crie uma conta grátis na Cloudflare e um API Token com o modelo **"Edit Cloudflare Workers"**.
2. No GitHub, em **Settings → Secrets and variables → Actions**, cadastre os *Secrets* `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID`, e as *Variables* `NEXT_PUBLIC_*` listadas em `.github/workflows/deploy-cloudflare.yml`.
3. A cada push na `main`, o workflow publica o Worker `dra-leticia-cabeca`. No painel da Cloudflare (Workers & Pages → dra-leticia-cabeca → Settings → Variables and Secrets) cadastre os segredos do servidor abaixo e ligue o domínio próprio em **Domains & Routes**.
4. Para testar localmente como na Cloudflare: `npm run cf:preview`.


1. **Segredos sempre no servidor:** nunca coloque `SUPABASE_SERVICE_ROLE_KEY`, `ASAAS_API_KEY`, `ASAAS_WEBHOOK_TOKEN`, `CAL_WEBHOOK_SECRET`, `GEMINI_API_KEY` ou `RESEND_API_KEY` com prefixo `NEXT_PUBLIC_` nem no Git. Cadastre-os apenas em **Cloudflare Pages / Workers → Settings → Environment Variables (Encrypted)**.
2. **Isolamento Paciente × Paciente:** garantido diretamente no PostgreSQL via RLS (`auth.uid() = user_id OR public.is_admin()`) em `profiles`, `orders`, `anamnesis_forms`, `patient_files`, `appointments`, `invoices`, `meal_plans` e `meal_plan_comments`. A agenda pública de disponibilidade usa a RPC `get_busy_calendar_slots`, que devolve somente horários ocupados sem nenhum dado pessoal.
3. **Promover apenas a Dra. Letícia a `admin`:** após ela criar sua conta no Supabase Auth, execute uma única vez no SQL Editor do Supabase:
   ```sql
   UPDATE public.profiles SET role = 'admin' WHERE email = 'draleticiacabeca@gmail.com';
   ```
   (Nenhum usuário comum consegue alterar a própria `role` graças ao trigger `prevent_role_escalation` da migration `0001`).
4. **Acesso protegido:** `/admin`, `/paciente` e `/api` estão bloqueados em `robots.txt`, fora do `sitemap.xml`, recebem `X-Robots-Tag: noindex, nofollow` + cabeçalhos OWASP (`HSTS`, `X-Content-Type-Options`, `X-Frame-Options`, `Permissions-Policy`) via `src/middleware.ts`, e todas as APIs críticas possuem rate limiting por IP.
