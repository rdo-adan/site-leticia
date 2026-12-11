-- ============================================================================
-- Migration 0007: endurecimento de segurança (auditoria de 04/12/2026)
-- NÃO foi aplicada automaticamente. Rode no SQL Editor do Supabase depois de
-- 0001–0006, quando o projeto do site estiver criado.
-- ============================================================================

-- 1. Paciente pode editar o próprio perfil (nome, WhatsApp etc.), mas não os
--    campos que o sistema controla: e-mail (vem do login), cliente no Asaas e
--    o registro do consentimento LGPD. Antes, a política "profiles_update_own"
--    deixava o próprio paciente trocar esses valores pelo navegador.
CREATE OR REPLACE FUNCTION public.protect_profile_system_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- SQL Editor (postgres), service_role (rotas do servidor/webhooks) e admin continuam livres.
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
