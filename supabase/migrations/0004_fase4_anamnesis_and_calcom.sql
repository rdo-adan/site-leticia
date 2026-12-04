-- ============================================================================
-- Fase 4: Questionário de Saúde (Anamnese) + Agendamento Cal.com (LC30 / LC60)
-- Execute no SQL Editor do Supabase após 0001, 0002 e 0003.
-- ============================================================================

-- 1. Metadados extras em `appointments` para fuso horário e reagendamentos Cal.com
ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS attendee_timezone text,
  ADD COLUMN IF NOT EXISTS rescheduled_from_uid text,
  ADD COLUMN IF NOT EXISTS cancelled_reason text;

-- 2. Índices para consultas rápidas no Portal do Paciente e Painel Admin
CREATE INDEX IF NOT EXISTS idx_anamnesis_status_submitted
  ON public.anamnesis_forms(status, submitted_at DESC);

CREATE INDEX IF NOT EXISTS idx_appointments_order_status
  ON public.appointments(order_id, status);

CREATE INDEX IF NOT EXISTS idx_appointments_scheduled_at
  ON public.appointments(scheduled_at ASC)
  WHERE status = 'scheduled';

-- 3. Garante que o paciente também consiga criar seu próprio rascunho de anamnese
-- caso acesse /paciente imediatamente após pagamento confirmado antes do job assíncrono.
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
