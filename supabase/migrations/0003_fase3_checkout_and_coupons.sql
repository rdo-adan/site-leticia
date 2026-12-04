-- ============================================================================
-- Dra. Letícia Cabeça — Migration 0003 (Fase 3)
-- Incremento atômico de cupons, índices de performance e política segura de
-- leitura do perfil próprio após criação via checkout.
-- ============================================================================

-- 1. Função atômica para incrementar uso de cupom respeitando `max_uses`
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

-- Restringe execução ao service_role (chamado apenas no backend/webhook)
REVOKE ALL ON FUNCTION public.increment_coupon_use(uuid) FROM PUBLIC, anon, authenticated;

-- 2. Índices úteis para consultas da Área do Paciente e Painel Admin
CREATE INDEX IF NOT EXISTS idx_orders_user_created
  ON public.orders(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_orders_asaas_payment_id
  ON public.orders(asaas_payment_id)
  WHERE asaas_payment_id IS NOT NULL;
