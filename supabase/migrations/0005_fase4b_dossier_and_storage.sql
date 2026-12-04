-- ============================================================================
-- Fase 4B: Dossiê Clínico do Paciente, Pasta de Arquivos (Storage) e Análise IA
-- Execute no SQL Editor do Supabase após 0001, 0002, 0003 e 0004.
-- ============================================================================

-- 1. Salva o Relatório Clínico calculado (IMC, TMB, GET, Idade Metabólica, etc.)
--    e o resultado estruturado da análise de fotos por IA na anamnese.
ALTER TABLE public.anamnesis_forms
  ADD COLUMN IF NOT EXISTS clinical_report jsonb,
  ADD COLUMN IF NOT EXISTS ai_body_analysis jsonb;

-- 2. Tabela de arquivos da pasta individual de cada paciente (fotos + exames + PDF)
CREATE TABLE IF NOT EXISTS public.patient_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (
    category IN ('photo_front', 'photo_side', 'photo_back', 'lab_exam', 'report_pdf')
  ),
  file_name text NOT NULL,
  mime_type text NOT NULL,
  size_bytes integer NOT NULL CHECK (size_bytes >= 0),
  storage_path text NOT NULL UNIQUE,
  ai_metadata jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_patient_files_order_id
  ON public.patient_files(order_id);

CREATE INDEX IF NOT EXISTS idx_patient_files_user_id
  ON public.patient_files(user_id);

ALTER TABLE public.patient_files ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "patient_files_select_own_or_admin" ON public.patient_files;
CREATE POLICY "patient_files_select_own_or_admin" ON public.patient_files
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "patient_files_insert_own" ON public.patient_files;
CREATE POLICY "patient_files_insert_own" ON public.patient_files
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "patient_files_delete_own_or_admin" ON public.patient_files;
CREATE POLICY "patient_files_delete_own_or_admin" ON public.patient_files
  FOR DELETE USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "patient_files_admin_all" ON public.patient_files;
CREATE POLICY "patient_files_admin_all" ON public.patient_files
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 3. Bucket privado de pastas dos pacientes no Supabase Storage
--    Estrutura: {user_id}/{order_id}/{category}/{filename}
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'patient-dossiers',
  'patient-dossiers',
  false,
  10485760, -- 10 MB por arquivo
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO NOTHING;

-- Políticas de Storage: cada paciente acessa apenas a própria pasta; Dra. Letícia (admin) acessa todas.
DROP POLICY IF EXISTS "dossier_storage_select_own_or_admin" ON storage.objects;
CREATE POLICY "dossier_storage_select_own_or_admin" ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'patient-dossiers'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

DROP POLICY IF EXISTS "dossier_storage_insert_own" ON storage.objects;
CREATE POLICY "dossier_storage_insert_own" ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'patient-dossiers'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "dossier_storage_delete_own_or_admin" ON storage.objects;
CREATE POLICY "dossier_storage_delete_own_or_admin" ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'patient-dossiers'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );
