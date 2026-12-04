import { z } from "zod";
import { createClient } from "@/lib/supabase/client";

export const leadSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  whatsapp: z.string().trim().max(30).optional().default(""),
  source: z.enum(["material", "contact", "newsletter"]),
  materialSlug: z.string().optional(),
  materialId: z.string().uuid().optional(),
  message: z.string().trim().max(2000).optional(),
  lgpdConsent: z.literal(true),
});

export type LeadInput = z.infer<typeof leadSchema>;

export interface LeadSubmitResult {
  ok: boolean;
  persistedToSupabase: boolean;
  error?: string;
}

/**
 * Grava lead no Supabase (`public.leads`) quando configurado.
 * Em modo preview/estático sem credenciais Supabase, valida normalmente e
 * retorna sucesso em modo local para não travar a experiência do visitante.
 */
export async function submitLead(input: LeadInput): Promise<LeadSubmitResult> {
  const parsed = leadSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      persistedToSupabase: false,
      error: "validation_error",
    };
  }

  const data = parsed.data;
  const supabase = createClient();

  if (!supabase) {
    return { ok: true, persistedToSupabase: false };
  }

  try {
    const { error } = await supabase.from("leads").insert({
      full_name: data.fullName,
      email: data.email.toLowerCase(),
      whatsapp: data.whatsapp || null,
      source: data.source,
      material_id: data.materialId ?? null,
      message: data.message || null,
      lgpd_consent: true,
    });

    if (error) {
      return {
        ok: false,
        persistedToSupabase: false,
        error: error.message,
      };
    }

    if (data.materialId) {
      await supabase.rpc("increment_material_download", {
        p_material_id: data.materialId,
      });
    }

    return { ok: true, persistedToSupabase: true };
  } catch {
    return { ok: true, persistedToSupabase: false };
  }
}
