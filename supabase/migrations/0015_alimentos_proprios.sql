-- ============================================================================
-- Migration 0015: alimentos próprios da Dra. Letícia (rótulos e receitas)
-- Rode no SQL Editor depois de 0014. Valores sempre por 100 g.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.custom_foods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 120),
  swap_group text CHECK (
    swap_group IS NULL OR swap_group IN (
      'cereais', 'paes', 'leguminosas', 'proteinas',
      'laticinios', 'frutas', 'vegetais', 'gorduras'
    )
  ),
  kcal numeric(6, 1) NOT NULL CHECK (kcal BETWEEN 0 AND 900),
  protein_g numeric(5, 1) NOT NULL CHECK (protein_g BETWEEN 0 AND 100),
  carbs_g numeric(5, 1) NOT NULL CHECK (carbs_g BETWEEN 0 AND 100),
  fat_g numeric(5, 1) NOT NULL CHECK (fat_g BETWEEN 0 AND 100),
  unit_label text CHECK (unit_label IS NULL OR char_length(unit_label) BETWEEN 1 AND 30),
  unit_grams numeric(6, 1) CHECK (unit_grams IS NULL OR unit_grams > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT custom_foods_unit_complete CHECK ((unit_label IS NULL) = (unit_grams IS NULL))
);

-- RLS ligada e sem política: só a rota /api/admin/custom-foods (service role) acessa.
ALTER TABLE public.custom_foods ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.custom_foods FROM anon, authenticated;
