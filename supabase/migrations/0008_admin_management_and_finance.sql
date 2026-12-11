-- ============================================================================
-- Migration 0008: Gestão Administrativa Completa, Financeiro da Dra. Letícia
--                 e Provisionamento da Conta Admin
-- Execute no SQL Editor do Supabase após 0001..0007.
-- ============================================================================

-- 1. Permite que apenas a Dra. Letícia (admin) remova perfis/pacientes de teste
--    ou inativos quando necessário (além das políticas já existentes).
DROP POLICY IF EXISTS "profiles_admin_all" ON public.profiles;
CREATE POLICY "profiles_admin_all" ON public.profiles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 2. Função de resumo financeiro mensal exclusiva para a Dra. Letícia (admin).
--    Retorna faturamento confirmado (OK 2 etapas), em verificação e pendente por mês.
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
-- PASSO ÚNICO APÓS CRIAR A CONTA DA DRA. LETÍCIA NO SUPABASE AUTH:
-- 1. Em Authentication -> Users -> Add user, crie a conta com e-mail e senha
--    inicial dela (ex.: draleticiacabeca@gmail.com).
-- 2. Rode a linha abaixo para torná-la administradora (depois ela pode alterar
--    o próprio e-mail e senha dentro da aba "Minha Conta & Segurança" do site):
--
-- UPDATE public.profiles SET role = 'admin' WHERE email = 'draleticiacabeca@gmail.com';
-- ============================================================================
