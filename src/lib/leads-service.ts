import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/supabase/client";

export const leadSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  whatsapp: z.string().trim().max(30).optional().default(""),
  source: z.enum(["material", "contact", "newsletter"]),
  materialSlug: z.string().max(120).optional(),
  message: z.string().trim().max(2000).optional(),
  lgpdConsent: z.literal(true),
});

export type LeadInput = z.infer<typeof leadSchema>;

export interface LeadSubmitResult {
  ok: boolean;
  error?: "validation_error" | "server_error";
}

/**
 * Envia o contato para /api/leads, que grava no banco e avisa a Dra. Letícia.
 * Sem Supabase (modo demonstração) só valida, para não travar quem está testando.
 */
export async function submitLead(input: LeadInput): Promise<LeadSubmitResult> {
  const parsed = leadSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "validation_error" };
  if (!isSupabaseConfigured()) return { ok: true };

  const res = await fetch("/api/leads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsed.data),
  }).catch(() => null);
  if (res?.ok) return { ok: true };
  return { ok: false, error: res?.status === 400 ? "validation_error" : "server_error" };
}
