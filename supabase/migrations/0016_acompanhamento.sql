-- ============================================================================
-- Migration 0016: acompanhamento do paciente (evolução semanal e retornos)
-- Rode no SQL Editor depois de 0015. Só cria tabelas novas.
-- ============================================================================

-- Um registro por paciente e por dia. O paciente responde bem-estar e medidas;
-- a Dra. Letícia pode lançar medidas da consulta.
CREATE TABLE IF NOT EXISTS public.progress_entries (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recorded_on date NOT NULL,
  weight_kg numeric(4, 1) CHECK (weight_kg BETWEEN 25 AND 350),
  waist_cm numeric(4, 1) CHECK (waist_cm BETWEEN 40 AND 250),
  hip_cm numeric(4, 1) CHECK (hip_cm BETWEEN 40 AND 250),
  sleep smallint CHECK (sleep BETWEEN 1 AND 5),
  energy smallint CHECK (energy BETWEEN 1 AND 5),
  adherence smallint CHECK (adherence BETWEEN 1 AND 5),
  note text CHECK (char_length(note) <= 500),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, recorded_on)
);

CREATE TABLE IF NOT EXISTS public.progress_settings (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  hide_weight boolean NOT NULL DEFAULT false,
  return_on date,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- RLS ligada e sem política: só as rotas do servidor acessam. É a rota que
-- retira o peso quando a Dra. Letícia ativa o modo sem peso.
ALTER TABLE public.progress_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.progress_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.progress_entries, public.progress_settings FROM anon, authenticated;
