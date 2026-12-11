-- ============================================================================
-- Migration 0009: Integridade, Normalização e Unicidade Estrita de Clientes
-- Regras de domínio garantidas diretamente no PostgreSQL:
-- 1. E-mail único (case-insensitive) por conta em `public.profiles`
-- 2. CPF único (somente 11 dígitos) por cliente — nunca compartilhado entre contas
-- 3. WhatsApp único (somente dígitos) por cliente — nunca compartilhado entre contas
-- 4. Nome completo (`full_name`) NÃO é UNIQUE para permitir homônimos reais,
--    mas é sempre normalizado (trim/espaços).
-- ============================================================================

-- 1. Função trigger para normalizar identificadores antes de INSERT/UPDATE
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
  -- Padroniza números brasileiros de 10 ou 11 dígitos com DDI 55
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

-- 2. Normaliza registros já existentes antes de criar os índices únicos
UPDATE public.profiles
SET
  email = lower(trim(email)),
  cpf = NULLIF(regexp_replace(COALESCE(cpf, ''), '\D', '', 'g'), ''),
  whatsapp = CASE
    WHEN length(regexp_replace(COALESCE(whatsapp, ''), '\D', '', 'g')) IN (10, 11)
      THEN '55' || regexp_replace(COALESCE(whatsapp, ''), '\D', '', 'g')
    ELSE NULLIF(regexp_replace(COALESCE(whatsapp, ''), '\D', '', 'g'), '')
  END;

-- 3. Restrições de formato (CHECK)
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

-- 4. Índices ÚNICOS estritos (1 E-mail = 1 Conta, 1 CPF = 1 Conta, 1 WhatsApp = 1 Conta)
CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_email_unique
  ON public.profiles (lower(email));

CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_cpf_unique
  ON public.profiles (cpf)
  WHERE cpf IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_whatsapp_unique
  ON public.profiles (whatsapp)
  WHERE whatsapp IS NOT NULL;
