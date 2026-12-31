-- ============================================================================
-- Migration 0013: a anamnese só é gravada pelo servidor
-- Rode no SQL Editor depois de 0001..0012.
--
-- Por quê: as regras antigas deixavam a paciente inserir ou editar a própria
-- anamnese direto pela API do Supabase, sem passar pela rota /api/anamnesis.
-- Assim ela podia gravar um "relatório clínico" (clinical_report) ou uma
-- "análise de fotos por IA" (ai_body_analysis) inventados, que apareceriam no
-- dossiê da Dra. Letícia como se tivessem sido calculados pelo site.
--
-- Nada do site para de funcionar: o site já salva a anamnese só pela rota
-- /api/anamnesis, que usa a chave de servidor (service role), recalcula o
-- relatório e valida a análise. A paciente continua lendo a própria anamnese
-- (política anamnesis_select_own_or_admin) e a administradora continua com
-- acesso total (anamnesis_admin_all).
-- ============================================================================

DROP POLICY IF EXISTS anamnesis_insert_own_paid ON public.anamnesis_forms;
DROP POLICY IF EXISTS anamnesis_update_own_draft ON public.anamnesis_forms;

-- Visitantes nunca escrevem; pacientes só leem. A administradora (authenticated
-- + is_admin) precisa manter escrita pelo painel, então o INSERT/UPDATE de
-- authenticated continua concedido e é a política anamnesis_admin_all que decide.
REVOKE INSERT, UPDATE, DELETE ON public.anamnesis_forms FROM anon;
