-- ============================================================================
-- Dra. Letícia Cabeça — Site & Plataforma Clínica
-- Migration 0001: Schema inicial, RLS rigoroso, triggers e seed de planos/cupons
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- Utilitário de updated_at automático
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. PROFILES (Pacientes + Admin Dra. Letícia)
-- ----------------------------------------------------------------------------
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'patient' CHECK (role IN ('patient', 'admin')),
  email text NOT NULL,
  full_name text,
  cpf text,
  birth_date date,
  whatsapp text,
  city_state text,
  gender text,
  lgpd_consent_at timestamptz,
  lgpd_consent_version text,
  lgpd_consent_ip text,
  asaas_customer_id text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Helper seguro para verificar se o usuário autenticado é admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- Cria perfil automaticamente ao cadastrar usuário no Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    'patient'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Impede que usuários comuns elevem seu próprio papel para admin
CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF session_user IN ('postgres', 'supabase_admin')
     OR auth.role() = 'service_role'
     OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.role IS DISTINCT FROM OLD.role THEN
    RAISE EXCEPTION 'Operação não permitida: alteração de papel restrita a administradores.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_prevent_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_escalation();

-- ----------------------------------------------------------------------------
-- 2. PLANS (Start Nutri, LC30, LC60 — editáveis pelo Painel Admin)
-- ----------------------------------------------------------------------------
CREATE TABLE public.plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  badge text NOT NULL,
  subtitle text NOT NULL,
  short_description text NOT NULL,
  price_cents integer NOT NULL CHECK (price_cents > 0),
  consultations_count integer NOT NULL DEFAULT 0 CHECK (consultations_count >= 0),
  whatsapp_support_days integer NOT NULL DEFAULT 0 CHECK (whatsapp_support_days >= 0),
  delivery_sla_text text NOT NULL,
  highlights jsonb NOT NULL DEFAULT '[]'::jsonb,
  audience_points jsonb NOT NULL DEFAULT '[]'::jsonb,
  included_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_plans_updated_at
  BEFORE UPDATE ON public.plans
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. COUPONS (Cupons dinâmicos: GB, EXPONT e futuros)
-- ----------------------------------------------------------------------------
CREATE TABLE public.coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code = upper(trim(code))),
  description text,
  discount_type text NOT NULL CHECK (discount_type IN ('percent', 'fixed_cents')),
  discount_value integer NOT NULL CHECK (discount_value > 0),
  applicable_plan_slugs text[],
  max_uses integer CHECK (max_uses IS NULL OR max_uses > 0),
  current_uses integer NOT NULL DEFAULT 0 CHECK (current_uses >= 0),
  expires_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_coupons_updated_at
  BEFORE UPDATE ON public.coupons
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. ORDERS (Pedidos e status de pagamento Asaas + status clínico)
-- ----------------------------------------------------------------------------
CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  plan_id uuid NOT NULL REFERENCES public.plans(id) ON DELETE RESTRICT,
  coupon_id uuid REFERENCES public.coupons(id) ON DELETE SET NULL,
  coupon_code_snapshot text,
  original_amount_cents integer NOT NULL CHECK (original_amount_cents > 0),
  discount_amount_cents integer NOT NULL DEFAULT 0 CHECK (discount_amount_cents >= 0),
  final_amount_cents integer NOT NULL CHECK (final_amount_cents >= 0),
  payment_provider text NOT NULL DEFAULT 'asaas',
  payment_method text CHECK (payment_method IN ('PIX', 'CREDIT_CARD', 'BOLETO')),
  asaas_payment_id text UNIQUE,
  asaas_invoice_url text,
  payment_status text NOT NULL DEFAULT 'pending' CHECK (
    payment_status IN ('pending', 'confirmed', 'received', 'overdue', 'refunded', 'cancelled')
  ),
  paid_at timestamptz,
  clinical_status text NOT NULL DEFAULT 'awaiting_payment' CHECK (
    clinical_status IN (
      'awaiting_payment',
      'awaiting_anamnesis',
      'awaiting_schedule',
      'in_preparation',
      'delivered_dietsystem',
      'completed',
      'cancelled'
    )
  ),
  delivery_due_at timestamptz,
  dietsystem_access_sent boolean NOT NULL DEFAULT false,
  admin_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_orders_user_id ON public.orders(user_id);
CREATE INDEX idx_orders_payment_status ON public.orders(payment_status);
CREATE INDEX idx_orders_clinical_status ON public.orders(clinical_status);

CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. ANAMNESIS FORMS (Questionário de saúde / anamnese online)
-- ----------------------------------------------------------------------------
CREATE TABLE public.anamnesis_forms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'reviewed')),
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  submitted_at timestamptz,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_anamnesis_user_id ON public.anamnesis_forms(user_id);

CREATE TRIGGER trg_anamnesis_updated_at
  BEFORE UPDATE ON public.anamnesis_forms
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. APPOINTMENTS (Consultas por videochamada LC30 / LC60 via Cal.com)
-- ----------------------------------------------------------------------------
CREATE TABLE public.appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  consultation_number integer NOT NULL DEFAULT 1 CHECK (consultation_number >= 1),
  cal_booking_uid text UNIQUE,
  scheduled_at timestamptz,
  meeting_url text,
  status text NOT NULL DEFAULT 'pending_schedule' CHECK (
    status IN ('pending_schedule', 'scheduled', 'completed', 'rescheduled', 'cancelled')
  ),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (order_id, consultation_number)
);

CREATE INDEX idx_appointments_user_id ON public.appointments(user_id);

CREATE TRIGGER trg_appointments_updated_at
  BEFORE UPDATE ON public.appointments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 7. MATERIALS (Biblioteca gratuita com lead + exclusiva para pacientes)
-- ----------------------------------------------------------------------------
CREATE TABLE public.materials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL,
  category text NOT NULL DEFAULT 'Guia Prático',
  file_path text,
  external_url text,
  cover_image_url text,
  is_free boolean NOT NULL DEFAULT true,
  allowed_plan_slugs text[] DEFAULT ARRAY['start-nutri', 'lc30', 'lc60'],
  is_published boolean NOT NULL DEFAULT true,
  download_count integer NOT NULL DEFAULT 0,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_materials_updated_at
  BEFORE UPDATE ON public.materials
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 8. LEADS (Captura de materiais gratuitos e mensagens de contato)
-- ----------------------------------------------------------------------------
CREATE TABLE public.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  email text NOT NULL,
  whatsapp text,
  source text NOT NULL DEFAULT 'material' CHECK (source IN ('material', 'contact', 'newsletter')),
  material_id uuid REFERENCES public.materials(id) ON DELETE SET NULL,
  message text,
  lgpd_consent boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_leads_email ON public.leads(email);
CREATE INDEX idx_leads_created_at ON public.leads(created_at DESC);

-- ----------------------------------------------------------------------------
-- 9. SITE SETTINGS (Configurações editáveis pelo Painel Admin)
-- ----------------------------------------------------------------------------
CREATE TABLE public.site_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_site_settings_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 10. WEBHOOK EVENTS (Idempotência para Asaas e Cal.com — apenas service_role/admin)
-- ----------------------------------------------------------------------------
CREATE TABLE public.webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL CHECK (provider IN ('asaas', 'calcom')),
  event_id text NOT NULL,
  event_type text NOT NULL,
  payload jsonb NOT NULL,
  processed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, event_id)
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) — DENY ALL POR PADRÃO
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.anamnesis_forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;

-- PROFILES
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "profiles_update_own_or_admin" ON public.profiles
  FOR UPDATE USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- PLANS (público lê ativos; admin gerencia tudo)
CREATE POLICY "plans_select_public_active" ON public.plans
  FOR SELECT USING (is_active = true OR public.is_admin());

CREATE POLICY "plans_admin_all" ON public.plans
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- COUPONS (apenas admin lê/edita; validação pública ocorre via API server-side)
CREATE POLICY "coupons_admin_all" ON public.coupons
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ORDERS (paciente lê os próprios pedidos; criação/atualização via API/admin)
CREATE POLICY "orders_select_own_or_admin" ON public.orders
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "orders_admin_all" ON public.orders
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ANAMNESIS FORMS (paciente lê e edita rascunho próprio; admin gerencia tudo)
CREATE POLICY "anamnesis_select_own_or_admin" ON public.anamnesis_forms
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "anamnesis_update_own_draft" ON public.anamnesis_forms
  FOR UPDATE USING (auth.uid() = user_id AND status = 'draft')
  WITH CHECK (auth.uid() = user_id AND status IN ('draft', 'submitted'));

CREATE POLICY "anamnesis_admin_all" ON public.anamnesis_forms
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- APPOINTMENTS
CREATE POLICY "appointments_select_own_or_admin" ON public.appointments
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "appointments_admin_all" ON public.appointments
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- MATERIALS (público vê catálogo publicado; download de exclusivos validado no backend/storage)
CREATE POLICY "materials_select_published" ON public.materials
  FOR SELECT USING (is_published = true OR public.is_admin());

CREATE POLICY "materials_admin_all" ON public.materials
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- LEADS (inserção controlada via API ou anônima; leitura apenas admin)
CREATE POLICY "leads_admin_select" ON public.leads
  FOR SELECT USING (public.is_admin());

CREATE POLICY "leads_admin_delete" ON public.leads
  FOR DELETE USING (public.is_admin());

-- SITE SETTINGS (público lê chaves públicas; admin gerencia tudo)
CREATE POLICY "site_settings_select_public" ON public.site_settings
  FOR SELECT USING (true);

CREATE POLICY "site_settings_admin_all" ON public.site_settings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- WEBHOOK EVENTS (somente admin/service_role)
CREATE POLICY "webhook_events_admin_select" ON public.webhook_events
  FOR SELECT USING (public.is_admin());

-- ============================================================================
-- SEED INICIAL: PLANOS OFICIAIS (conforme Cópia de Dra. Letícia Cabeça.pdf + Formulario.pdf)
-- ============================================================================
INSERT INTO public.plans (
  slug, name, badge, subtitle, short_description, price_cents,
  consultations_count, whatsapp_support_days, delivery_sla_text,
  highlights, audience_points, included_items, display_order
) VALUES
(
  'start-nutri',
  'Start Nutri',
  'Consultoria Nutricional',
  'SEM VIDEOCHAMADA',
  'Serviço de planejamento alimentar 100% online e assíncrono (sem videochamada), indicado para quem busca organização nutricional prática com base na sua rotina e objetivos.',
  10000,
  0,
  0,
  'Até 5 dias úteis após o preenchimento do questionário',
  '[
    "Planejamento alimentar individualizado",
    "Lista de substituições e materiais de apoio no app DietSystem",
    "Entrega: até 5 dias úteis após o preenchimento do questionário"
  ]'::jsonb,
  '[
    {"title": "Rotina corrida", "description": "Quem precisa de organização alimentar prática sem encaixar uma consulta ao vivo na agenda."},
    {"title": "Primeiro passo", "description": "Quem quer iniciar uma mudança alimentar com orientação individualizada e investimento acessível."},
    {"title": "Autonomia no dia a dia", "description": "Quem prefere responder a um questionário detalhado e acompanhar tudo pelo app DietSystem."},
    {"title": "Segurança nas escolhas", "description": "Quem busca um plano estruturado com lista de substituições para não ficar na dúvida na hora de comer."}
  ]'::jsonb,
  '[
    "Análise completa do questionário detalhado (rotina, preferências, histórico e treinos)",
    "Cálculo e elaboração de plano alimentar individualizado com lista de substituições",
    "Acesso ao plano e materiais de apoio pelo aplicativo DietSystem",
    "Prazo de entrega: até 5 dias úteis após o preenchimento completo do formulário"
  ]'::jsonb,
  1
),
(
  'lc30',
  'LC30',
  'Acompanhamento Mensal',
  '1 CONSULTA',
  'Atendimento nutricional individualizado por videochamada (duração média de 50 a 60 minutos) com foco em investigação clínica, ajuste de hábitos e estratégia nutricional personalizada.',
  20000,
  1,
  30,
  'Plano no app DietSystem em até 48h após a consulta',
  '[
    "Atendimento por videochamada com foco em investigação clínica",
    "Ajuste de hábitos e estratégia personalizada",
    "Plano no app DietSystem em até 48h após a consulta",
    "Materiais complementares e suporte via WhatsApp por 30 dias"
  ]'::jsonb,
  '[
    {"title": "Investigação clínica", "description": "Quem busca uma avaliação aprofundada por videochamada, com escuta atenta e estratégia personalizada."},
    {"title": "Acompanhamento próximo", "description": "Quem quer ajustar hábitos ao longo de 30 dias com suporte pelo WhatsApp para tirar dúvidas no dia a dia."},
    {"title": "Plano estruturado e prático", "description": "Quem deseja receber o plano alimentar no app DietSystem em até 48h após a consulta, com clareza para aplicar na rotina."},
    {"title": "Evolução contínua", "description": "Quem procura um mês de direcionamento para construir constância e testar ajustes com segurança."}
  ]'::jsonb,
  '[
    "Pré-consulta com questionário clínico e guia de avaliação física por fotos/medidas",
    "Consulta online ao vivo (50 a 60 min) para anamnese aprofundada e definição de metas",
    "Plano alimentar individualizado liberado no aplicativo DietSystem em até 48h após a consulta",
    "Materiais complementares e suporte via WhatsApp por 30 dias para dúvidas sobre o plano"
  ]'::jsonb,
  2
),
(
  'lc60',
  'LC60',
  'Acompanhamento Bimestral',
  '2 CONSULTAS',
  'Programa de acompanhamento contínuo com duração de 60 dias, voltado para evolução consistente, ajustes periódicos de estratégia e suporte próximo na adesão ao plano.',
  36000,
  2,
  60,
  'Plano no app DietSystem em até 48h após cada consulta',
  '[
    "Atendimento por videochamada com foco em investigação clínica",
    "Ajuste de hábitos e estratégia personalizada",
    "Plano no app DietSystem em até 48h após a consulta",
    "Materiais complementares e suporte via WhatsApp por 60 dias"
  ]'::jsonb,
  '[
    {"title": "Processo com mais tempo e ajustes", "description": "Quem busca acompanhamento bimestral com duas consultas para reavaliar respostas e refinar a estratégia com calma."},
    {"title": "Investigação clínica aprofundada", "description": "Quem precisa de avaliação detalhada por videochamada e quer tempo para observar exames, sintomas e hábitos no dia a dia."},
    {"title": "Suporte contínuo por 60 dias", "description": "Quem valoriza ter acompanhamento próximo pelo WhatsApp durante dois meses para manter a constância e tirar dúvidas."},
    {"title": "Evolução sustentável", "description": "Quem quer construir mudanças reais e duradouras, com plano no app DietSystem em até 48h e ajustes ao longo do percurso."}
  ]'::jsonb,
  '[
    "2 consultas online ao vivo (consulta inicial + reavaliação e ajuste de rota após 30 dias)",
    "Avaliação evolutiva por fotos e medidas no aplicativo (30 e 60 dias)",
    "Uma atualização do plano alimentar e lista de substituições após 30 dias, conforme sua resposta metabólica e rotina",
    "Suporte direto via WhatsApp durante todo o período de 60 dias para dúvidas e ajustes pontuais"
  ]'::jsonb,
  3
)
ON CONFLICT (slug) DO NOTHING;

-- ============================================================================
-- SEED INICIAL: CUPONS EXISTENTES (conforme precos.jpeg — 10% de desconto)
-- ============================================================================
INSERT INTO public.coupons (code, description, discount_type, discount_value, applicable_plan_slugs, is_active) VALUES
  ('GB', 'Parceria GB — 10% de desconto em todos os planos', 'percent', 10, NULL, true),
  ('EXPONT', 'Parceria EXPONT — 10% de desconto no Start Nutri', 'percent', 10, ARRAY['start-nutri'], true)
ON CONFLICT (code) DO NOTHING;

-- ============================================================================
-- SEED INICIAL: CONFIGURAÇÕES DO SITE
-- ============================================================================
INSERT INTO public.site_settings (key, value) VALUES
  ('contact', '{"whatsapp_number": "559181124178", "instagram_handle": "@leticiacabecaa", "email": "draleticiacabeca@gmail.com", "linkedin_url": "https://www.linkedin.com/in/leticia-cabeca/", "orcid_url": "https://orcid.org/0000-0002-9303-8643", "lattes_url": "http://lattes.cnpq.br/6167587016731433"}'::jsonb),
  ('scheduling', '{"cal_lc30_url": "", "cal_lc60_url": ""}'::jsonb),
  ('announcement', '{"enabled": false, "text": ""}'::jsonb)
ON CONFLICT (key) DO NOTHING;
