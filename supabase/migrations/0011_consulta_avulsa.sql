-- ============================================================================
-- Migration 0011: consulta avulsa (fora dos planos LC) com chamado e conversa
-- Rode no SQL Editor depois de 0001..0010.
--
-- Fluxo: o paciente pede a consulta -> a Dra. Letícia recebe o chamado (e-mail)
-- -> aprova e informa o valor -> combinam dia e horário na conversa do chamado
-- -> a Dra. registra o horário -> o paciente vê tudo, só para leitura.
--
-- Segurança: o navegador do paciente só LÊ as próprias linhas (RLS).
-- Toda escrita passa pelas rotas /api/patient/extra-consultations e
-- /api/admin/extra-consultations (service role), que conferem o dono e
-- só deixam o paciente criar o pedido e escrever na conversa. Valor, status,
-- data e link da consulta só a administradora altera.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.extra_consultations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'requested' CHECK (
    status IN ('requested', 'approved', 'scheduled', 'completed', 'declined', 'cancelled')
  ),
  reason text NOT NULL CHECK (char_length(reason) BETWEEN 5 AND 1500),
  preferred_times text CHECK (preferred_times IS NULL OR char_length(preferred_times) <= 500),
  modality text NOT NULL DEFAULT 'online' CHECK (modality IN ('online', 'presencial')),
  price_cents integer CHECK (price_cents IS NULL OR (price_cents >= 0 AND price_cents <= 10000000)),
  payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'waived')),
  payment_url text CHECK (payment_url IS NULL OR char_length(payment_url) <= 500),
  admin_message text CHECK (admin_message IS NULL OR char_length(admin_message) <= 1500),
  scheduled_at timestamptz,
  duration_min integer CHECK (duration_min IS NULL OR duration_min BETWEEN 15 AND 240),
  meeting_url text CHECK (meeting_url IS NULL OR char_length(meeting_url) <= 500),
  location text CHECK (location IS NULL OR char_length(location) <= 300),
  approved_at timestamptz,
  scheduled_set_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT extra_consultations_scheduled_has_date CHECK (
    status <> 'scheduled' OR scheduled_at IS NOT NULL
  )
);

CREATE INDEX IF NOT EXISTS idx_extra_consultations_user
  ON public.extra_consultations(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_extra_consultations_status
  ON public.extra_consultations(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_extra_consultations_scheduled_at
  ON public.extra_consultations(scheduled_at)
  WHERE status = 'scheduled';

DROP TRIGGER IF EXISTS trg_extra_consultations_updated_at ON public.extra_consultations;
CREATE TRIGGER trg_extra_consultations_updated_at
  BEFORE UPDATE ON public.extra_consultations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.extra_consultation_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  consultation_id uuid NOT NULL REFERENCES public.extra_consultations(id) ON DELETE CASCADE,
  author_role text NOT NULL CHECK (author_role IN ('patient', 'admin')),
  author_name text NOT NULL CHECK (char_length(author_name) <= 160),
  message text NOT NULL CHECK (char_length(message) BETWEEN 1 AND 1500),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_extra_consultation_messages_thread
  ON public.extra_consultation_messages(consultation_id, created_at ASC);

-- ----------------------------------------------------------------------------
-- RLS: paciente lê só o que é dele; nada de escrita direta pelo navegador.
-- ----------------------------------------------------------------------------
ALTER TABLE public.extra_consultations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.extra_consultation_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "extra_consultations_select_own_or_admin" ON public.extra_consultations;
CREATE POLICY "extra_consultations_select_own_or_admin" ON public.extra_consultations
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "extra_consultations_admin_all" ON public.extra_consultations;
CREATE POLICY "extra_consultations_admin_all" ON public.extra_consultations
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "extra_consultation_messages_select_own_or_admin" ON public.extra_consultation_messages;
CREATE POLICY "extra_consultation_messages_select_own_or_admin" ON public.extra_consultation_messages
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.extra_consultations ec
      WHERE ec.id = consultation_id AND ec.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "extra_consultation_messages_admin_all" ON public.extra_consultation_messages;
CREATE POLICY "extra_consultation_messages_admin_all" ON public.extra_consultation_messages
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- Agenda: consulta avulsa marcada também ocupa o horário (sem dados do paciente).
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
    AND a.scheduled_at <= p_end
  UNION
  SELECT ec.scheduled_at AS slot_start
  FROM public.extra_consultations ec
  WHERE ec.status = 'scheduled'
    AND ec.scheduled_at IS NOT NULL
    AND ec.scheduled_at >= p_start
    AND ec.scheduled_at <= p_end;
$$;

REVOKE ALL ON FUNCTION public.get_busy_calendar_slots(timestamptz, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_busy_calendar_slots(timestamptz, timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_busy_calendar_slots(timestamptz, timestamptz) TO service_role;

-- Atualização em tempo real no painel do paciente e da Dra. Letícia
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.extra_consultations;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.extra_consultation_messages;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
