-- Troca, nos textos já gravados no banco, a promessa de entrega pelo aplicativo
-- DietSystem pela entrega na Área do Paciente (planos, materiais e notícias).
-- Só altera texto: preços, slugs, pedidos e status continuam iguais.
-- Pode rodar mais de uma vez sem problema.

CREATE OR REPLACE FUNCTION pg_temp.sem_dietsystem(t text) RETURNS text
LANGUAGE sql IMMUTABLE AS $$
  SELECT
    regexp_replace(
    regexp_replace(
    regexp_replace(
    regexp_replace(
    regexp_replace(
    regexp_replace(t,
      'Substituições Inteligentes no DietSystem', 'Substituições Inteligentes', 'g'),
      'pelo (app|aplicativo) DietSystem', 'pela Área do Paciente', 'g'),
      '\mno (app |aplicativo )?DietSystem', 'na Área do Paciente', 'g'),
      '\m[io]n the DietSystem app', 'in your Patient Area', 'g'),
      '\men la (app|aplicación) DietSystem', 'en tu Área de Paciente', 'g'),
      'fotos e medidas no aplicativo', 'fotos e medidas na Área do Paciente', 'g')
$$;

UPDATE public.plans SET
  delivery_sla_text = pg_temp.sem_dietsystem(delivery_sla_text),
  highlights        = pg_temp.sem_dietsystem(highlights::text)::jsonb,
  audience_points   = pg_temp.sem_dietsystem(audience_points::text)::jsonb,
  included_items    = pg_temp.sem_dietsystem(included_items::text)::jsonb;

UPDATE public.materials SET
  title       = pg_temp.sem_dietsystem(title),
  description = replace(description, 'listas de equivalência do aplicativo', 'listas de substituição do seu plano')
WHERE slug = 'manual-substituicoes-dietsystem';

UPDATE public.site_settings SET value = pg_temp.sem_dietsystem(value::text)::jsonb
WHERE key = 'news_feed';
