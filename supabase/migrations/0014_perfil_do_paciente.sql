-- ============================================================================
-- Migration 0014: perfil do paciente (foto, endereço, altura, peso, profissão)
-- Rode no SQL Editor depois de 0001..0012 (não depende da 0013).
--
-- Só acrescenta colunas vazias em public.profiles; nenhum dado existente muda.
-- Quem vê e edita continua igual: as políticas profiles_select_own_or_admin e
-- profiles_update_own_or_admin (só o próprio paciente e a Dra. Letícia).
-- A foto fica no bucket privado "patient-dossiers", em {user_id}/perfil/.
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
