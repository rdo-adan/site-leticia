-- ============================================================================
-- Fase 5: Faturas (2 etapas), Dieta + Lista de Compras + Comentários em Tempo Real,
--         Agenda Privada (Zero Paciente x Paciente) e Blindagem RLS
-- Execute no SQL Editor do Supabase após 0001..0005.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. INVOICES (Faturas mensais organizadas por Ano / Mês + Verificação 2 Etapas)
-- ----------------------------------------------------------------------------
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
  -- Etapa 1: pagamento no gateway (Asaas) ou envio de comprovante pelo cliente
  gateway_status text NOT NULL DEFAULT 'pending' CHECK (
    gateway_status IN ('pending', 'paid_gateway', 'receipt_submitted', 'overdue', 'refunded')
  ),
  receipt_file_name text,
  receipt_storage_path text,
  receipt_uploaded_at timestamptz,
  -- Etapa 2: conferência e OK final da Dra. Letícia
  nutritionist_verified boolean NOT NULL DEFAULT false,
  nutritionist_verified_at timestamptz,
  nutritionist_verified_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  nutritionist_notes text,
  -- Status consolidado exibido na interface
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

-- ----------------------------------------------------------------------------
-- 2. MEAL PLANS (Dieta estruturada + Lista de compras — editável pela Dra. Letícia)
-- ----------------------------------------------------------------------------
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
  -- Estrutura: [{ id, time, name, kcal, items: [{ id, food, quantity, substitutions }] }]
  meals jsonb NOT NULL DEFAULT '[]'::jsonb,
  -- Estrutura: [{ id, category, item, quantity }]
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

-- ----------------------------------------------------------------------------
-- 3. MEAL PLAN COMMENTS (Negociação de ingredientes/receitas em tempo real)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.meal_plan_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meal_plan_id uuid NOT NULL REFERENCES public.meal_plans(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  author_role text NOT NULL CHECK (author_role IN ('patient', 'admin')),
  author_name text NOT NULL,
  meal_id text, -- opcional: comenta em uma refeição específica
  tag text NOT NULL DEFAULT 'swap_request' CHECK (
    tag IN ('liked', 'swap_request', 'question', 'nutritionist_reply')
  ),
  message text NOT NULL CHECK (char_length(message) >= 2 AND char_length(message) <= 1500),
  resolved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_meal_comments_plan_created
  ON public.meal_plan_comments(meal_plan_id, created_at ASC);

-- ----------------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY (Isolamento Absoluto: NUNCA Paciente x Paciente)
-- ----------------------------------------------------------------------------
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_plan_comments ENABLE ROW LEVEL SECURITY;

-- INVOICES: paciente vê apenas as próprias faturas e só pode anexar comprovante nas suas;
--           apenas admin (Dra. Letícia) pode marcar nutritionist_verified = true!
DROP POLICY IF EXISTS "invoices_select_own_or_admin" ON public.invoices;
CREATE POLICY "invoices_select_own_or_admin" ON public.invoices
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "invoices_admin_all" ON public.invoices;
CREATE POLICY "invoices_admin_all" ON public.invoices
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- MEAL PLANS: paciente lê apenas sua própria dieta; apenas Dra. Letícia cria/edita.
DROP POLICY IF EXISTS "meal_plans_select_own_or_admin" ON public.meal_plans;
CREATE POLICY "meal_plans_select_own_or_admin" ON public.meal_plans
  FOR SELECT USING ((auth.uid() = user_id AND is_published = true) OR public.is_admin());

DROP POLICY IF EXISTS "meal_plans_admin_all" ON public.meal_plans;
CREATE POLICY "meal_plans_admin_all" ON public.meal_plans
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- MEAL PLAN COMMENTS: paciente lê e cria comentários apenas no próprio plano; Dra. Letícia em todos.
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

-- ----------------------------------------------------------------------------
-- 5. AGENDA PRIVADA (RPC que expõe SOMENTE horários ocupados — ZERO dados de pacientes)
-- ----------------------------------------------------------------------------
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

-- Habilita Realtime para dieta, comentários e faturas (atualização instantânea paciente <-> Dra. Letícia)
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
