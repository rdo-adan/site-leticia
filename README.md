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

## Banco de Dados (Supabase)

1. Crie um projeto gratuito exclusivo para a Dra. Letícia em [supabase.com](https://supabase.com).
2. No **SQL Editor** do Supabase, execute o arquivo:
   - `supabase/migrations/0001_initial_schema.sql`
3. Copie `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY` para o `.env.local`.

## Identidade Visual Extraída do PDF Oficial

- **Bordô / Vinho Primário:** `#5A051D` (escuro `#3A0211`)
- **Creme Card:** `#F2E5D3`
- **Off-white Quente:** `#FBF2EB`
- **Tipografia:** `Cormorant Garamond` (Display), `Lora` (Corpo), `Alice` (Editorial), `Montserrat` (Labels/Uppercase)

## Fases do Projeto

- [x] **Fase 1:** Identidade visual editorial, curadoria/otimização das fotos (WebP leve), estrutura Next.js + exportação GitHub Pages, Home + **Quem Sou Eu** (Lattes, ORCID, LinkedIn, CRN-7 20308 e Cofundadora da Nutrilha), canais oficiais conectados, tradução completa (**PT-BR**, **EN-US**, **ES-ES**) + schema SQL/RLS completo.
- [x] **Fase 2:** Páginas dinâmicas de Materiais (filtros, modal de captura de leads com LGPD + guia formatado para download/PDF), formulário real de Contato gravando em `public.leads` (+ envio para WhatsApp) e **Botão flutuante "Tire suas dúvidas" (Chatbot guiado trilíngue com links integrados)** + migration `0002_fase2_leads_and_materials.sql`.
- [ ] **Fase 3:** Autenticação, Inscrição + LGPD, Cupons dinâmicos (`GB`, `EXPONT`), Checkout Asaas (Pix/Cartão + Webhook) e Área do Paciente.
- [ ] **Fase 4:** Questionário de Saúde multi-etapas + Agendamento Cal.com integrado (LC30 / LC60).
- [ ] **Fase 5:** Painel Admin da Dra. Letícia + E-mails (Resend) + Deploy na Cloudflare.
