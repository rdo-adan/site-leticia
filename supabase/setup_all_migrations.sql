-- ============================================================================
-- Dra. Letícia Cabeça — Site & Plataforma Clínica
-- SCRIPT CONSOLIDADO (Migrations 0001 a 0008 — 100% Idempotente)
--
-- COMO USAR:
-- 1. Crie um PROJETO NOVO e exclusivo no Supabase (ex.: site-dra-leticia).
-- 2. Abra "SQL Editor" -> "New query", cole TODO este arquivo e clique "Run".
-- 3. Depois, vá em Authentication -> Users -> Add user e crie a conta da
--    Dra. Letícia (draleticiacabeca@gmail.com + senha inicial).
-- 4. Por fim, rode o comando único de promoção a admin listado no rodapé.
-- ============================================================================

-- ============================================================================
-- PARTE 1 (0001): Schema inicial, RLS rigoroso, triggers e seed de planos/cupons
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Utilitário de updated_at automático
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 1. PROFILES (Pacientes + Admin Dra. Letícia)
CREATE TABLE IF NOT EXISTS public.profiles (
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

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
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

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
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

DROP TRIGGER IF EXISTS trg_profiles_prevent_role_escalation ON public.profiles;
CREATE TRIGGER trg_profiles_prevent_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_escalation();

-- 2. PLANS (Start Nutri, LC30, LC60 — editáveis pelo Painel Admin)
CREATE TABLE IF NOT EXISTS public.plans (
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

DROP TRIGGER IF EXISTS trg_plans_updated_at ON public.plans;
CREATE TRIGGER trg_plans_updated_at
  BEFORE UPDATE ON public.plans
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. COUPONS (Cupons dinâmicos: GB, EXPONT e futuros)
CREATE TABLE IF NOT EXISTS public.coupons (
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

DROP TRIGGER IF EXISTS trg_coupons_updated_at ON public.coupons;
CREATE TRIGGER trg_coupons_updated_at
  BEFORE UPDATE ON public.coupons
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. ORDERS (Pedidos e status de pagamento Asaas + status clínico)
CREATE TABLE IF NOT EXISTS public.orders (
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

CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON public.orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_clinical_status ON public.orders(clinical_status);

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. ANAMNESIS FORMS (Questionário de saúde / anamnese online)
CREATE TABLE IF NOT EXISTS public.anamnesis_forms (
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

CREATE INDEX IF NOT EXISTS idx_anamnesis_user_id ON public.anamnesis_forms(user_id);

DROP TRIGGER IF EXISTS trg_anamnesis_updated_at ON public.anamnesis_forms;
CREATE TRIGGER trg_anamnesis_updated_at
  BEFORE UPDATE ON public.anamnesis_forms
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. APPOINTMENTS (Consultas por videochamada LC30 / LC60 via Cal.com)
CREATE TABLE IF NOT EXISTS public.appointments (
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

CREATE INDEX IF NOT EXISTS idx_appointments_user_id ON public.appointments(user_id);

DROP TRIGGER IF EXISTS trg_appointments_updated_at ON public.appointments;
CREATE TRIGGER trg_appointments_updated_at
  BEFORE UPDATE ON public.appointments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. MATERIALS (Biblioteca gratuita com lead + exclusiva para pacientes)
CREATE TABLE IF NOT EXISTS public.materials (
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

DROP TRIGGER IF EXISTS trg_materials_updated_at ON public.materials;
CREATE TRIGGER trg_materials_updated_at
  BEFORE UPDATE ON public.materials
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 8. LEADS (Captura de materiais gratuitos e mensagens de contato)
CREATE TABLE IF NOT EXISTS public.leads (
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

CREATE INDEX IF NOT EXISTS idx_leads_email ON public.leads(email);
CREATE INDEX IF NOT EXISTS idx_leads_created_at ON public.leads(created_at DESC);

-- 9. SITE SETTINGS (Configurações editáveis pelo Painel Admin)
CREATE TABLE IF NOT EXISTS public.site_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_site_settings_updated_at ON public.site_settings;
CREATE TRIGGER trg_site_settings_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 10. WEBHOOK EVENTS (Idempotência para Asaas e Cal.com — apenas service_role/admin)
CREATE TABLE IF NOT EXISTS public.webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL CHECK (provider IN ('asaas', 'calcom')),
  event_id text NOT NULL,
  event_type text NOT NULL,
  payload jsonb NOT NULL,
  processed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, event_id)
);

-- ROW LEVEL SECURITY (RLS) — DENY ALL POR PADRÃO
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
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_or_admin" ON public.profiles
  FOR UPDATE USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- PLANS
DROP POLICY IF EXISTS "plans_select_public_active" ON public.plans;
CREATE POLICY "plans_select_public_active" ON public.plans
  FOR SELECT USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "plans_admin_all" ON public.plans;
CREATE POLICY "plans_admin_all" ON public.plans
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- COUPONS
DROP POLICY IF EXISTS "coupons_admin_all" ON public.coupons;
CREATE POLICY "coupons_admin_all" ON public.coupons
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ORDERS
DROP POLICY IF EXISTS "orders_select_own_or_admin" ON public.orders;
CREATE POLICY "orders_select_own_or_admin" ON public.orders
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "orders_admin_all" ON public.orders;
CREATE POLICY "orders_admin_all" ON public.orders
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ANAMNESIS FORMS
DROP POLICY IF EXISTS "anamnesis_select_own_or_admin" ON public.anamnesis_forms;
CREATE POLICY "anamnesis_select_own_or_admin" ON public.anamnesis_forms
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "anamnesis_update_own_draft" ON public.anamnesis_forms;
CREATE POLICY "anamnesis_update_own_draft" ON public.anamnesis_forms
  FOR UPDATE USING (auth.uid() = user_id AND status = 'draft')
  WITH CHECK (auth.uid() = user_id AND status IN ('draft', 'submitted'));

DROP POLICY IF EXISTS "anamnesis_admin_all" ON public.anamnesis_forms;
CREATE POLICY "anamnesis_admin_all" ON public.anamnesis_forms
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- APPOINTMENTS
DROP POLICY IF EXISTS "appointments_select_own_or_admin" ON public.appointments;
CREATE POLICY "appointments_select_own_or_admin" ON public.appointments
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "appointments_admin_all" ON public.appointments;
CREATE POLICY "appointments_admin_all" ON public.appointments
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- MATERIALS
DROP POLICY IF EXISTS "materials_select_published" ON public.materials;
CREATE POLICY "materials_select_published" ON public.materials
  FOR SELECT USING (is_published = true OR public.is_admin());

DROP POLICY IF EXISTS "materials_admin_all" ON public.materials;
CREATE POLICY "materials_admin_all" ON public.materials
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- LEADS
DROP POLICY IF EXISTS "leads_admin_select" ON public.leads;
CREATE POLICY "leads_admin_select" ON public.leads
  FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "leads_admin_delete" ON public.leads;
CREATE POLICY "leads_admin_delete" ON public.leads
  FOR DELETE USING (public.is_admin());

-- SITE SETTINGS
DROP POLICY IF EXISTS "site_settings_select_public" ON public.site_settings;
CREATE POLICY "site_settings_select_public" ON public.site_settings
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "site_settings_admin_all" ON public.site_settings;
CREATE POLICY "site_settings_admin_all" ON public.site_settings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- WEBHOOK EVENTS
DROP POLICY IF EXISTS "webhook_events_admin_select" ON public.webhook_events;
CREATE POLICY "webhook_events_admin_select" ON public.webhook_events
  FOR SELECT USING (public.is_admin());

-- SEED INICIAL: PLANOS OFICIAIS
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

-- SEED INICIAL: CUPONS EXISTENTES
INSERT INTO public.coupons (code, description, discount_type, discount_value, applicable_plan_slugs, is_active) VALUES
  ('GB', 'Parceria GB — 10% de desconto em todos os planos', 'percent', 10, NULL, true),
  ('EXPONT', 'Parceria EXPONT — 10% de desconto no Start Nutri', 'percent', 10, ARRAY['start-nutri'], true)
ON CONFLICT (code) DO NOTHING;

-- SEED INICIAL: CONFIGURAÇÕES DO SITE
INSERT INTO public.site_settings (key, value) VALUES
  ('contact', '{"whatsapp_number": "559181124178", "instagram_handle": "@leticiacabecaa", "email": "draleticiacabeca@gmail.com", "linkedin_url": "https://www.linkedin.com/in/leticia-cabeca/", "orcid_url": "https://orcid.org/0000-0002-9303-8643", "lattes_url": "http://lattes.cnpq.br/6167587016731433"}'::jsonb),
  ('scheduling', '{"cal_lc30_url": "", "cal_lc60_url": ""}'::jsonb),
  ('announcement', '{"enabled": false, "text": ""}'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- ============================================================================
-- PARTE 2 (0002): Leads públicos + RPC de download + Seed de materiais
-- ============================================================================

DROP POLICY IF EXISTS "leads_public_insert" ON public.leads;
CREATE POLICY "leads_public_insert" ON public.leads
  FOR INSERT
  WITH CHECK (
    lgpd_consent = true
    AND length(trim(full_name)) >= 2
    AND length(trim(email)) >= 5
    AND position('@' in email) > 1
  );

CREATE OR REPLACE FUNCTION public.increment_material_download(p_material_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.materials
  SET download_count = download_count + 1
  WHERE id = p_material_id AND is_published = true;
END;
$$;

GRANT EXECUTE ON FUNCTION public.increment_material_download(uuid) TO anon, authenticated;

INSERT INTO public.materials (
  slug, title, description, category, is_free, allowed_plan_slugs, is_published, display_order
) VALUES
(
  'guia-compras-inteligentes',
  'Guia de Compras Inteligentes no Mercado',
  'Como ler rótulos sem complicação, montar um carrinho equilibrado em proteínas, fibras e carboidratos e economizar tempo na semana.',
  'Guia Prático',
  true,
  ARRAY['start-nutri', 'lc30', 'lc60'],
  true,
  1
),
(
  'checklist-organizacao-semanal',
  'Checklist de Organização Semanal (Meal Prep Leve)',
  'Passo a passo prático para deixar a base das refeições pronta em até 90 minutos, mantendo variedade e constância mesmo na rotina corrida.',
  'Checklist',
  true,
  ARRAY['start-nutri', 'lc30', 'lc60'],
  true,
  2
),
(
  'guia-fome-saciedade-hidratacao',
  'Sinais de Fome, Saciedade e Hidratação',
  'Ferramenta prática baseada em evidências para reconhecer fome real, ajustar saciedade nas refeições e calcular sua meta diária de água.',
  'Educação Nutricional',
  true,
  ARRAY['start-nutri', 'lc30', 'lc60'],
  true,
  3
),
(
  'guia-avaliacao-fisica-fotos-medidas',
  'Guia Oficial de Avaliação Física por Fotos e Medidas',
  'Protocolo padronizado de iluminação, ângulos e pontos anatômicos para acompanhar sua evolução corporal com precisão nos ciclos de 30 e 60 dias.',
  'Protocolo Clínico',
  false,
  ARRAY['lc30', 'lc60'],
  true,
  4
),
(
  'manual-substituicoes-dietsystem',
  'Manual de Substituições Inteligentes no DietSystem',
  'Como usar as listas de equivalência do aplicativo para variar cardápios sem comprometer calorias, proteínas ou resposta metabólica.',
  'Material de Apoio',
  false,
  ARRAY['start-nutri', 'lc30', 'lc60'],
  true,
  5
),
(
  'estrategias-fora-de-casa-viagens',
  'Estratégias para Refeições Fora de Casa e Viagens',
  'Orientações práticas para restaurantes, eventos sociais e viagens — mantendo resultados sem radicalismo nem culpa.',
  'Guia Avançado',
  false,
  ARRAY['start-nutri', 'lc30', 'lc60'],
  true,
  6
)
ON CONFLICT (slug) DO NOTHING;

-- ============================================================================
-- PARTE 3 (0003): Incremento atômico de cupons e índices de pedidos
-- ============================================================================

CREATE OR REPLACE FUNCTION public.increment_coupon_use(p_coupon_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  updated_count integer;
BEGIN
  UPDATE public.coupons
  SET current_uses = current_uses + 1
  WHERE id = p_coupon_id
    AND is_active = true
    AND (expires_at IS NULL OR expires_at > now())
    AND (max_uses IS NULL OR current_uses < max_uses);

  GET DIAGNOSTICS updated_count = ROW_COUNT;
  RETURN updated_count > 0;
END;
$$;

REVOKE ALL ON FUNCTION public.increment_coupon_use(uuid) FROM PUBLIC, anon, authenticated;

CREATE INDEX IF NOT EXISTS idx_orders_user_created
  ON public.orders(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_orders_asaas_payment_id
  ON public.orders(asaas_payment_id)
  WHERE asaas_payment_id IS NOT NULL;

-- ============================================================================
-- PARTE 4 (0004): Anamnese + Agendamento Cal.com
-- ============================================================================

ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS attendee_timezone text,
  ADD COLUMN IF NOT EXISTS rescheduled_from_uid text,
  ADD COLUMN IF NOT EXISTS cancelled_reason text;

CREATE INDEX IF NOT EXISTS idx_anamnesis_status_submitted
  ON public.anamnesis_forms(status, submitted_at DESC);

CREATE INDEX IF NOT EXISTS idx_appointments_order_status
  ON public.appointments(order_id, status);

CREATE INDEX IF NOT EXISTS idx_appointments_scheduled_at
  ON public.appointments(scheduled_at ASC)
  WHERE status = 'scheduled';

DROP POLICY IF EXISTS "anamnesis_insert_own_paid" ON public.anamnesis_forms;
CREATE POLICY "anamnesis_insert_own_paid" ON public.anamnesis_forms
  FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND status IN ('draft', 'submitted')
    AND EXISTS (
      SELECT 1
      FROM public.orders o
      WHERE o.id = order_id
        AND o.user_id = auth.uid()
        AND o.payment_status IN ('confirmed', 'received')
    )
  );

-- ============================================================================
-- PARTE 5 (0005): Dossiê Clínico, Pasta de Arquivos (Storage) e Análise IA
-- ============================================================================

ALTER TABLE public.anamnesis_forms
  ADD COLUMN IF NOT EXISTS clinical_report jsonb,
  ADD COLUMN IF NOT EXISTS ai_body_analysis jsonb;

CREATE TABLE IF NOT EXISTS public.patient_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (
    category IN ('photo_front', 'photo_side', 'photo_back', 'lab_exam', 'report_pdf')
  ),
  file_name text NOT NULL,
  mime_type text NOT NULL,
  size_bytes integer NOT NULL CHECK (size_bytes >= 0),
  storage_path text NOT NULL UNIQUE,
  ai_metadata jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_patient_files_order_id
  ON public.patient_files(order_id);

CREATE INDEX IF NOT EXISTS idx_patient_files_user_id
  ON public.patient_files(user_id);

ALTER TABLE public.patient_files ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "patient_files_select_own_or_admin" ON public.patient_files;
CREATE POLICY "patient_files_select_own_or_admin" ON public.patient_files
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "patient_files_insert_own" ON public.patient_files;
CREATE POLICY "patient_files_insert_own" ON public.patient_files
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "patient_files_delete_own_or_admin" ON public.patient_files;
CREATE POLICY "patient_files_delete_own_or_admin" ON public.patient_files
  FOR DELETE USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "patient_files_admin_all" ON public.patient_files;
CREATE POLICY "patient_files_admin_all" ON public.patient_files
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'patient-dossiers',
  'patient-dossiers',
  false,
  10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "dossier_storage_select_own_or_admin" ON storage.objects;
CREATE POLICY "dossier_storage_select_own_or_admin" ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'patient-dossiers'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

DROP POLICY IF EXISTS "dossier_storage_insert_own" ON storage.objects;
CREATE POLICY "dossier_storage_insert_own" ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'patient-dossiers'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "dossier_storage_delete_own_or_admin" ON storage.objects;
CREATE POLICY "dossier_storage_delete_own_or_admin" ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'patient-dossiers'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

-- ============================================================================
-- PARTE 6 (0006): Faturas (2 etapas), Dieta, Comentários Realtime e Agenda Privada
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reference_year integer NOT NULL CHECK (reference_year >= 2024 AND reference_year <= 2100),
  reference_month integer NOT NULL CHECK (reference_month >= 1 AND reference_month <= 12),
  plan_name text NOT NULL,
  amount_cents integer NOT NULL CHECK (amount_cents >= 0),
  due_date date NOT NULL,
  asaas_payment_id text UNIQUE,
  asaas_invoice_url text,
  gateway_status text NOT NULL DEFAULT 'pending' CHECK (
    gateway_status IN ('pending', 'paid_gateway', 'receipt_submitted', 'overdue', 'refunded')
  ),
  receipt_file_name text,
  receipt_storage_path text,
  receipt_uploaded_at timestamptz,
  nutritionist_verified boolean NOT NULL DEFAULT false,
  nutritionist_verified_at timestamptz,
  nutritionist_verified_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  nutritionist_notes text,
  display_status text GENERATED ALWAYS AS (
    CASE
      WHEN nutritionist_verified = true THEN 'confirmed_ok'
      WHEN gateway_status IN ('paid_gateway', 'receipt_submitted') THEN 'awaiting_nutritionist_ok'
      ELSE 'pending'
    END
  ) STORED,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (order_id, reference_year, reference_month)
);

CREATE INDEX IF NOT EXISTS idx_invoices_user_year_month
  ON public.invoices(user_id, reference_year DESC, reference_month DESC);

CREATE INDEX IF NOT EXISTS idx_invoices_pending_verification
  ON public.invoices(nutritionist_verified, gateway_status)
  WHERE nutritionist_verified = false;

DROP TRIGGER IF EXISTS trg_invoices_updated_at ON public.invoices;
CREATE TRIGGER trg_invoices_updated_at
  BEFORE UPDATE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.meal_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'Plano Alimentar Individualizado',
  subtitle text,
  daily_kcal_target integer,
  protein_target_g integer,
  carbs_target_g integer,
  fat_target_g integer,
  water_target_liters numeric(4,2),
  general_notes text,
  meals jsonb NOT NULL DEFAULT '[]'::jsonb,
  shopping_list jsonb NOT NULL DEFAULT '[]'::jsonb,
  version integer NOT NULL DEFAULT 1,
  is_published boolean NOT NULL DEFAULT true,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_meal_plans_user_id ON public.meal_plans(user_id);

DROP TRIGGER IF EXISTS trg_meal_plans_updated_at ON public.meal_plans;
CREATE TRIGGER trg_meal_plans_updated_at
  BEFORE UPDATE ON public.meal_plans
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.meal_plan_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meal_plan_id uuid NOT NULL REFERENCES public.meal_plans(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  author_role text NOT NULL CHECK (author_role IN ('patient', 'admin')),
  author_name text NOT NULL,
  meal_id text,
  tag text NOT NULL DEFAULT 'swap_request' CHECK (
    tag IN ('liked', 'swap_request', 'question', 'nutritionist_reply')
  ),
  message text NOT NULL CHECK (char_length(message) >= 2 AND char_length(message) <= 1500),
  resolved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_meal_comments_plan_created
  ON public.meal_plan_comments(meal_plan_id, created_at ASC);

ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_plan_comments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "invoices_select_own_or_admin" ON public.invoices;
CREATE POLICY "invoices_select_own_or_admin" ON public.invoices
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "invoices_admin_all" ON public.invoices;
CREATE POLICY "invoices_admin_all" ON public.invoices
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "meal_plans_select_own_or_admin" ON public.meal_plans;
CREATE POLICY "meal_plans_select_own_or_admin" ON public.meal_plans
  FOR SELECT USING ((auth.uid() = user_id AND is_published = true) OR public.is_admin());

DROP POLICY IF EXISTS "meal_plans_admin_all" ON public.meal_plans;
CREATE POLICY "meal_plans_admin_all" ON public.meal_plans
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "meal_comments_select_own_or_admin" ON public.meal_plan_comments;
CREATE POLICY "meal_comments_select_own_or_admin" ON public.meal_plan_comments
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.meal_plans mp
      WHERE mp.id = meal_plan_id AND mp.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "meal_comments_insert_own_patient" ON public.meal_plan_comments;
CREATE POLICY "meal_comments_insert_own_patient" ON public.meal_plan_comments
  FOR INSERT WITH CHECK (
    auth.uid() = user_id
    AND author_role = 'patient'
    AND EXISTS (
      SELECT 1 FROM public.meal_plans mp
      WHERE mp.id = meal_plan_id AND mp.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "meal_comments_admin_all" ON public.meal_plan_comments;
CREATE POLICY "meal_comments_admin_all" ON public.meal_plan_comments
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE OR REPLACE FUNCTION public.get_busy_calendar_slots(
  p_start timestamptz,
  p_end timestamptz
)
RETURNS TABLE (slot_start timestamptz)
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT a.scheduled_at AS slot_start
  FROM public.appointments a
  WHERE a.status = 'scheduled'
    AND a.scheduled_at IS NOT NULL
    AND a.scheduled_at >= p_start
    AND a.scheduled_at <= p_end;
$$;

REVOKE ALL ON FUNCTION public.get_busy_calendar_slots(timestamptz, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_busy_calendar_slots(timestamptz, timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_busy_calendar_slots(timestamptz, timestamptz) TO service_role;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.meal_plans;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.meal_plan_comments;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.invoices;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ============================================================================
-- PARTE 7 (0007): Endurecimento de segurança em profiles
-- ============================================================================

CREATE OR REPLACE FUNCTION public.protect_profile_system_fields()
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

  IF NEW.email IS DISTINCT FROM OLD.email
     OR NEW.asaas_customer_id IS DISTINCT FROM OLD.asaas_customer_id
     OR NEW.lgpd_consent_at IS DISTINCT FROM OLD.lgpd_consent_at
     OR NEW.lgpd_consent_version IS DISTINCT FROM OLD.lgpd_consent_version
     OR NEW.lgpd_consent_ip IS DISTINCT FROM OLD.lgpd_consent_ip THEN
    RAISE EXCEPTION 'Operação não permitida: campo controlado pelo sistema.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_protect_system_fields ON public.profiles;
CREATE TRIGGER trg_profiles_protect_system_fields
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_system_fields();

-- ============================================================================
-- PARTE 8 (0008): Gestão Administrativa Completa e Financeiro da Dra. Letícia
-- ============================================================================

DROP POLICY IF EXISTS "profiles_admin_all" ON public.profiles;
CREATE POLICY "profiles_admin_all" ON public.profiles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE OR REPLACE FUNCTION public.get_admin_financial_summary(p_year integer DEFAULT EXTRACT(YEAR FROM now())::integer)
RETURNS TABLE (
  reference_year integer,
  reference_month integer,
  confirmed_ok_cents bigint,
  awaiting_ok_cents bigint,
  pending_cents bigint,
  invoices_count bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'Acesso restrito à administração.';
  END IF;

  RETURN QUERY
  SELECT
    i.reference_year,
    i.reference_month,
    COALESCE(SUM(CASE WHEN i.nutritionist_verified = true THEN i.amount_cents ELSE 0 END), 0)::bigint AS confirmed_ok_cents,
    COALESCE(SUM(CASE WHEN i.nutritionist_verified = false AND i.gateway_status IN ('paid_gateway', 'receipt_submitted') THEN i.amount_cents ELSE 0 END), 0)::bigint AS awaiting_ok_cents,
    COALESCE(SUM(CASE WHEN i.nutritionist_verified = false AND i.gateway_status IN ('pending', 'overdue') THEN i.amount_cents ELSE 0 END), 0)::bigint AS pending_cents,
    COUNT(*)::bigint AS invoices_count
  FROM public.invoices i
  WHERE i.reference_year = p_year
  GROUP BY i.reference_year, i.reference_month
  ORDER BY i.reference_month ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_admin_financial_summary(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_admin_financial_summary(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_financial_summary(integer) TO service_role;

-- ============================================================================
-- PARTE 9 (0009): Integridade, Normalização e Unicidade Estrita de Clientes
-- (1 E-mail, 1 CPF e 1 WhatsApp únicos por conta no PostgreSQL)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.normalize_profile_identifiers()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  digits_cpf text;
  digits_wa text;
BEGIN
  IF NEW.email IS NOT NULL THEN
    NEW.email := lower(trim(NEW.email));
  END IF;

  IF NEW.full_name IS NOT NULL THEN
    NEW.full_name := regexp_replace(trim(NEW.full_name), '\s+', ' ', 'g');
  END IF;

  digits_cpf := regexp_replace(COALESCE(NEW.cpf, ''), '\D', '', 'g');
  NEW.cpf := NULLIF(digits_cpf, '');

  digits_wa := regexp_replace(COALESCE(NEW.whatsapp, ''), '\D', '', 'g');
  IF length(digits_wa) IN (10, 11) THEN
    digits_wa := '55' || digits_wa;
  END IF;
  NEW.whatsapp := NULLIF(digits_wa, '');

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_normalize_identifiers ON public.profiles;
CREATE TRIGGER trg_profiles_normalize_identifiers
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.normalize_profile_identifiers();

DO $$
BEGIN
  ALTER TABLE public.profiles
    ADD CONSTRAINT chk_profiles_cpf_format
    CHECK (cpf IS NULL OR cpf ~ '^\d{11}$');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.profiles
    ADD CONSTRAINT chk_profiles_whatsapp_format
    CHECK (whatsapp IS NULL OR (whatsapp ~ '^\d+$' AND length(whatsapp) BETWEEN 10 AND 15));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_email_unique
  ON public.profiles (lower(email));

CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_cpf_unique
  ON public.profiles (cpf)
  WHERE cpf IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_whatsapp_unique
  ON public.profiles (whatsapp)
  WHERE whatsapp IS NOT NULL;

-- ============================================================================
-- PRÓXIMO PASSO ÚNICO (após rodar este script):
-- 1. Vá em Authentication -> Users -> Add user e crie:
--    Email: draleticiacabeca@gmail.com  (com uma senha provisória forte)
--    Marque "Auto Confirm User" para já poder logar sem confirmar e-mail.
-- 2. Depois rode APENAS a linha abaixo no SQL Editor:
--
--    UPDATE public.profiles SET role = 'admin' WHERE email = 'draleticiacabeca@gmail.com';
-- ============================================================================


-- ============================================================================
-- PARTE 10 (0010): Privacidade de site_settings e arquivos do paciente
-- ============================================================================

-- 1. site_settings deixava QUALQUER visitante ler tudo direto pela API REST do
--    Supabase (a chave anon fica no JavaScript do site). Isso expunha:
--    - "scheduling": agenda manual com nome, e-mail e WhatsApp de pacientes;
--    - "custom_materials_studio": conteúdo completo dos materiais pagos/exclusivos;
--    - "news_feed": rascunhos não publicados; "profile_brand": preferências internas.
--    O site lê essas configurações só pela rota /api/settings (service role), que já
--    filtra o que é público. Então a leitura direta passa a ser só da administradora.
DROP POLICY IF EXISTS "site_settings_select_public" ON public.site_settings;
DROP POLICY IF EXISTS "site_settings_select_admin" ON public.site_settings;
CREATE POLICY "site_settings_select_admin" ON public.site_settings
  FOR SELECT USING (public.is_admin());

-- 2. Paciente podia criar linhas em patient_files direto pela API REST, apontando
--    para qualquer pedido/caminho. O upload real passa pela rota /api/anamnesis/files
--    (service role, confere dono do pedido e o conteúdo do arquivo), então a
--    inserção direta pelo navegador deixa de ser permitida.
DROP POLICY IF EXISTS "patient_files_insert_own" ON public.patient_files;


-- ============================================================================
-- PARTE 14 (0014): Perfil do paciente (foto, endereço, altura, peso, profissão)
-- ============================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS avatar_path text,
  ADD COLUMN IF NOT EXISTS address_postal_code text,
  ADD COLUMN IF NOT EXISTS address_street text,
  ADD COLUMN IF NOT EXISTS address_number text,
  ADD COLUMN IF NOT EXISTS address_complement text,
  ADD COLUMN IF NOT EXISTS address_district text,
  ADD COLUMN IF NOT EXISTS profession text,
  ADD COLUMN IF NOT EXISTS height_cm numeric(4, 1),
  ADD COLUMN IF NOT EXISTS weight_kg numeric(4, 1);

-- O paciente pode gravar no próprio perfil direto pela API do Supabase, então os
-- limites valem no banco. O caminho da foto só pode apontar para a pasta dele:
-- sem isso, daria para apontar para a foto de outra pessoa.
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS chk_profiles_avatar_path;
ALTER TABLE public.profiles ADD CONSTRAINT chk_profiles_avatar_path
  CHECK (avatar_path IS NULL OR avatar_path ~ ('^' || id::text || '/perfil/[0-9a-f-]+\.jpg$'));

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS chk_profiles_personal_data;
ALTER TABLE public.profiles ADD CONSTRAINT chk_profiles_personal_data
  CHECK (
    (height_cm IS NULL OR height_cm BETWEEN 110 AND 235)
    AND (weight_kg IS NULL OR weight_kg BETWEEN 25 AND 350)
    AND length(coalesce(address_postal_code, '')) <= 12
    AND length(coalesce(address_street, '')) <= 160
    AND length(coalesce(address_number, '')) <= 20
    AND length(coalesce(address_complement, '')) <= 80
    AND length(coalesce(address_district, '')) <= 80
    AND length(coalesce(profession, '')) <= 120
  );


-- ============================================================================
-- PARTE 15 (0015): Alimentos próprios da Dra. Letícia (rótulos e receitas)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.custom_foods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 120),
  swap_group text CHECK (
    swap_group IS NULL OR swap_group IN (
      'cereais', 'paes', 'leguminosas', 'proteinas',
      'laticinios', 'frutas', 'vegetais', 'gorduras'
    )
  ),
  kcal numeric(6, 1) NOT NULL CHECK (kcal BETWEEN 0 AND 900),
  protein_g numeric(5, 1) NOT NULL CHECK (protein_g BETWEEN 0 AND 100),
  carbs_g numeric(5, 1) NOT NULL CHECK (carbs_g BETWEEN 0 AND 100),
  fat_g numeric(5, 1) NOT NULL CHECK (fat_g BETWEEN 0 AND 100),
  unit_label text CHECK (unit_label IS NULL OR char_length(unit_label) BETWEEN 1 AND 30),
  unit_grams numeric(6, 1) CHECK (unit_grams IS NULL OR unit_grams > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT custom_foods_unit_complete CHECK ((unit_label IS NULL) = (unit_grams IS NULL))
);

-- RLS ligada e sem política: só a rota /api/admin/custom-foods (service role) acessa.
ALTER TABLE public.custom_foods ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.custom_foods FROM anon, authenticated;


-- ============================================================================
-- PARTE 16 (0016): Acompanhamento do paciente (evolução semanal e retornos)
-- ============================================================================

-- Um registro por paciente e por dia. O paciente responde bem-estar e medidas;
-- a Dra. Letícia pode lançar medidas da consulta.
CREATE TABLE IF NOT EXISTS public.progress_entries (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recorded_on date NOT NULL,
  weight_kg numeric(4, 1) CHECK (weight_kg BETWEEN 25 AND 350),
  waist_cm numeric(4, 1) CHECK (waist_cm BETWEEN 40 AND 250),
  hip_cm numeric(4, 1) CHECK (hip_cm BETWEEN 40 AND 250),
  sleep smallint CHECK (sleep BETWEEN 1 AND 5),
  energy smallint CHECK (energy BETWEEN 1 AND 5),
  adherence smallint CHECK (adherence BETWEEN 1 AND 5),
  note text CHECK (char_length(note) <= 500),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, recorded_on)
);

CREATE TABLE IF NOT EXISTS public.progress_settings (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  hide_weight boolean NOT NULL DEFAULT false,
  return_on date,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- RLS ligada e sem política: só as rotas do servidor acessam. É a rota que
-- retira o peso quando a Dra. Letícia ativa o modo sem peso.
ALTER TABLE public.progress_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.progress_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.progress_entries, public.progress_settings FROM anon, authenticated;

-- Troca, nos textos já gravados no banco, a promessa de entrega pelo aplicativo
-- DietSystem pela entrega na Área do Paciente (planos, materiais e notícias).
-- Só altera texto: preços, slugs, pedidos e status continuam iguais.
-- Pode rodar mais de uma vez sem problema.

CREATE OR REPLACE FUNCTION pg_temp.sem_dietsystem(t text) RETURNS text
LANGUAGE sql IMMUTABLE AS $$
  SELECT
    regexp_replace(
    regexp_replace(
    regexp_replace(
    regexp_replace(
    regexp_replace(
    regexp_replace(t,
      'Substituições Inteligentes no DietSystem', 'Substituições Inteligentes', 'g'),
      'pelo (app|aplicativo) DietSystem', 'pela Área do Paciente', 'g'),
      '\mno (app |aplicativo )?DietSystem', 'na Área do Paciente', 'g'),
      '\m[io]n the DietSystem app', 'in your Patient Area', 'g'),
      '\men la (app|aplicación) DietSystem', 'en tu Área de Paciente', 'g'),
      'fotos e medidas no aplicativo', 'fotos e medidas na Área do Paciente', 'g')
$$;

UPDATE public.plans SET
  delivery_sla_text = pg_temp.sem_dietsystem(delivery_sla_text),
  highlights        = pg_temp.sem_dietsystem(highlights::text)::jsonb,
  audience_points   = pg_temp.sem_dietsystem(audience_points::text)::jsonb,
  included_items    = pg_temp.sem_dietsystem(included_items::text)::jsonb;

UPDATE public.materials SET
  title       = pg_temp.sem_dietsystem(title),
  description = replace(description, 'listas de equivalência do aplicativo', 'listas de substituição do seu plano')
WHERE slug = 'manual-substituicoes-dietsystem';

UPDATE public.site_settings SET value = pg_temp.sem_dietsystem(value::text)::jsonb
WHERE key = 'news_feed';
