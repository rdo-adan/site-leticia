-- ============================================================================
-- Migration 0010: privacidade de site_settings e arquivos do paciente
-- (revisão pré-lançamento de 11/12/2026). Rode no SQL Editor depois de 0001..0009.
-- ============================================================================

-- 1. site_settings deixava QUALQUER visitante ler tudo direto pela API REST do
--    Supabase (a chave anon fica no JavaScript do site). Isso expunha:
--    - "scheduling": agenda manual com nome, e-mail e WhatsApp de pacientes;
--    - "custom_materials_studio": conteúdo completo dos materiais pagos/exclusivos;
--    - "news_feed": rascunhos não publicados; "profile_brand": preferências internas.
--    O site lê essas configurações só pela rota /api/settings (service role), que já
--    filtra o que é público. Então a leitura direta passa a ser só da administradora.
DROP POLICY IF EXISTS "site_settings_select_public" ON public.site_settings;
DROP POLICY IF EXISTS "site_settings_select_admin" ON public.site_settings;
CREATE POLICY "site_settings_select_admin" ON public.site_settings
  FOR SELECT USING (public.is_admin());

-- 2. Paciente podia criar linhas em patient_files direto pela API REST, apontando
--    para qualquer pedido/caminho. O upload real passa pela rota /api/anamnesis/files
--    (service role, confere dono do pedido e o conteúdo do arquivo), então a
--    inserção direta pelo navegador deixa de ser permitida.
DROP POLICY IF EXISTS "patient_files_insert_own" ON public.patient_files;
