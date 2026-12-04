-- ============================================================================
-- Dra. Letícia Cabeça — Migration 0002 (Fase 2)
-- Políticas RLS seguras para captura pública de leads + RPC de download
-- + Seed inicial de materiais gratuitos e exclusivos
-- ============================================================================

-- 1. Permite inserção pública controlada em `leads` (somente INSERT com LGPD aceito).
-- Leitura, edição e exclusão continuam estritamente bloqueadas para não-admins.
DROP POLICY IF EXISTS "leads_public_insert" ON public.leads;
CREATE POLICY "leads_public_insert" ON public.leads
  FOR INSERT
  WITH CHECK (
    lgpd_consent = true
    AND length(trim(full_name)) >= 2
    AND length(trim(email)) >= 5
    AND position('@' in email) > 1
  );

-- 2. Função RPC segura para incrementar contador de downloads sem abrir UPDATE público
CREATE OR REPLACE FUNCTION public.increment_material_download(p_material_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.materials
  SET download_count = download_count + 1
  WHERE id = p_material_id AND is_published = true;
END;
$$;

GRANT EXECUTE ON FUNCTION public.increment_material_download(uuid) TO anon, authenticated;

-- 3. Seed inicial de materiais (3 gratuitos com captura de lead + 3 exclusivos para pacientes)
INSERT INTO public.materials (
  slug, title, description, category, is_free, allowed_plan_slugs, is_published, display_order
) VALUES
(
  'guia-compras-inteligentes',
  'Guia de Compras Inteligentes no Mercado',
  'Como ler rótulos sem complicação, montar um carrinho equilibrado em proteínas, fibras e carboidratos e economizar tempo na semana.',
  'Guia Prático',
  true,
  ARRAY['start-nutri', 'lc30', 'lc60'],
  true,
  1
),
(
  'checklist-organizacao-semanal',
  'Checklist de Organização Semanal (Meal Prep Leve)',
  'Passo a passo prático para deixar a base das refeições pronta em até 90 minutos, mantendo variedade e constância mesmo na rotina corrida.',
  'Checklist',
  true,
  ARRAY['start-nutri', 'lc30', 'lc60'],
  true,
  2
),
(
  'guia-fome-saciedade-hidratacao',
  'Sinais de Fome, Saciedade e Hidratação',
  'Ferramenta prática baseada em evidências para reconhecer fome real, ajustar saciedade nas refeições e calcular sua meta diária de água.',
  'Educação Nutricional',
  true,
  ARRAY['start-nutri', 'lc30', 'lc60'],
  true,
  3
),
(
  'guia-avaliacao-fisica-fotos-medidas',
  'Guia Oficial de Avaliação Física por Fotos e Medidas',
  'Protocolo padronizado de iluminação, ângulos e pontos anatômicos para acompanhar sua evolução corporal com precisão nos ciclos de 30 e 60 dias.',
  'Protocolo Clínico',
  false,
  ARRAY['lc30', 'lc60'],
  true,
  4
),
(
  'manual-substituicoes-dietsystem',
  'Manual de Substituições Inteligentes no DietSystem',
  'Como usar as listas de equivalência do aplicativo para variar cardápios sem comprometer calorias, proteínas ou resposta metabólica.',
  'Material de Apoio',
  false,
  ARRAY['start-nutri', 'lc30', 'lc60'],
  true,
  5
),
(
  'estrategias-fora-de-casa-viagens',
  'Estratégias para Refeições Fora de Casa e Viagens',
  'Orientações práticas para restaurantes, eventos sociais e viagens — mantendo resultados sem radicalismo nem culpa.',
  'Guia Avançado',
  false,
  ARRAY['start-nutri', 'lc30', 'lc60'],
  true,
  6
)
ON CONFLICT (slug) DO NOTHING;
