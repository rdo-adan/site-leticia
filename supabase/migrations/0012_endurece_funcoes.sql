-- ============================================================================
-- Migration 0012: fecha avisos do verificador de segurança do Supabase
-- Rode no SQL Editor depois de 0001..0011.
--
-- Nada do site para de funcionar:
-- - Funções de gatilho (cadastro, proteção do perfil, RLS automática) rodam
--   sozinhas pelo banco; ninguém precisa chamá-las pela API.
-- - A agenda de horários livres é lida pela rota /api/calendar/busy-slots,
--   que usa a chave de servidor (service role), então visitantes continuam
--   vendo os horários.
-- - O resumo financeiro só é usado pelo servidor/admin.
-- Ficam como estão, de propósito:
-- - is_admin(): as regras de acesso (RLS) a usam para todo usuário.
-- - increment_material_download(): o formulário de materiais (sem login) a
--   chama para somar +1 no contador de downloads; só faz isso.
-- ============================================================================

-- 1. Funções de gatilho: não podem ser chamadas pela API REST
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.prevent_role_escalation() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.protect_profile_system_fields() FROM PUBLIC, anon, authenticated;
DO $$
BEGIN
  REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
EXCEPTION WHEN undefined_function THEN NULL;
END $$;

-- 2. Agenda e financeiro: só o servidor (service role)
REVOKE EXECUTE ON FUNCTION public.get_busy_calendar_slots(timestamptz, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_busy_calendar_slots(timestamptz, timestamptz) TO service_role;
REVOKE EXECUTE ON FUNCTION public.get_admin_financial_summary(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_financial_summary(integer) TO service_role;

-- 3. search_path fixo (evita sequestro de nomes por outro schema)
ALTER FUNCTION public.set_updated_at() SET search_path = public;
DO $$
BEGIN
  ALTER FUNCTION public.normalize_profile_identifiers() SET search_path = public;
EXCEPTION WHEN undefined_function THEN NULL;
END $$;
