import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApiContext } from "@/lib/admin-auth-server";
import { checkRateLimit, getClientIp } from "@/lib/security";
import {
  type NewsFeedState,
  type RichCustomMaterial,
} from "@/lib/studio-store";
import { createAdminSupabase } from "@/lib/supabase/admin";

const ALLOWED_KEYS = [
  "news_feed",
  "custom_materials_studio",
  "scheduling",
  "profile_brand",
  "announcement",
] as const;

type AllowedKey = (typeof ALLOWED_KEYS)[number];

const MAX_SETTINGS_PAYLOAD_BYTES = 250_000; // 250 KB

function isAllowedKey(k: string | null): k is AllowedKey {
  return Boolean(k && (ALLOWED_KEYS as readonly string[]).includes(k));
}

const putSchema = z.object({
  key: z.enum(ALLOWED_KEYS),
  value: z.unknown(),
});

/**
 * GET /api/settings?key=...
 * Retorna configurações públicas editáveis pela Dra. Letícia (site_settings).
 * Sanitiza rigorosamente dados privados, rascunhos e conteúdo integral de materiais pagos
 * para qualquer chamador que não seja a administradora autenticada.
 */
export async function GET(request: Request) {
  const rl = checkRateLimit("settings-get", getClientIp(request), 120, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Muitas requisições. Aguarde instantes." },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(request.url);
  const key = searchParams.get("key");

  if (!isAllowedKey(key)) {
    return NextResponse.json(
      { ok: false, error: "Chave de configuração inválida." },
      { status: 400 }
    );
  }

  const admin = createAdminSupabase();
  if (!admin) {
    return NextResponse.json({ ok: true, mode: "preview", value: null });
  }

  const { data, error } = await admin
    .from("site_settings")
    .select("value, updated_at")
    .eq("key", key)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { ok: false, error: "Erro ao carregar configuração." },
      { status: 500 }
    );
  }

  let value = data?.value ?? null;

  if (value && typeof value === "object") {
    const ctx = await requireAdminApiContext();
    const isAdmin = ctx.status === "ok";

    if (!isAdmin) {
      // 1. Agenda: nunca expor agendamentos nem nomes de pacientes
      if (key === "scheduling") {
        const sanitized = { ...(value as Record<string, unknown>) };
        delete sanitized.appointments;
        value = sanitized;
      }

      // 2. Materiais pagos / exclusivos: nunca vazar o conteúdo completo (`sections`, `externalUrl` ou PDFs) antes do pagamento/login
      if (key === "custom_materials_studio") {
        const rawStudio = value as {
          items?: RichCustomMaterial[];
          hiddenDefaultSlugs?: string[];
        };
        const publicItems = (rawStudio.items ?? [])
          .filter((m) => m.isPublished)
          .map((m) => {
            if (m.pricingMode === "free") {
              return { ...m, pdfStoragePath: m.pdfStoragePath ? "__ready__" : undefined };
            }
            return {
              ...m,
              sections: [],
              externalUrl: undefined,
              pdfStoragePath: m.pdfStoragePath ? "__locked__" : undefined,
              pdfDemoDataUrl: undefined,
            };
          });
        value = {
          items: publicItems,
          hiddenDefaultSlugs: rawStudio.hiddenDefaultSlugs ?? [],
        };
      }

      // 3. Notícias: ocultar rascunhos não publicados
      if (key === "news_feed") {
        const rawFeed = value as NewsFeedState;
        value = {
          config: rawFeed.config,
          items: (rawFeed.items ?? []).filter((item) => item.isPublished),
        };
      }

      // 4. Perfil público: remover preferências internas de notificação
      if (key === "profile_brand") {
        const sanitized = { ...(value as Record<string, unknown>) };
        delete sanitized.notifications;
        value = sanitized;
      }
    }
  }

  return NextResponse.json({
    ok: true,
    mode: "live",
    value,
    updatedAt: data?.updated_at ?? null,
  });
}

/**
 * PUT /api/settings
 * Somente a Dra. Letícia (admin autenticado) pode salvar configurações.
 */
export async function PUT(request: Request) {
  const rl = checkRateLimit("settings-put", getClientIp(request), 40, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Limite de alterações por minuto atingido." },
      { status: 429 }
    );
  }

  const ctx = await requireAdminApiContext();
  if (ctx.status === "preview") {
    return NextResponse.json({ ok: true, mode: "preview" });
  }
  if (ctx.status !== "ok") {
    return NextResponse.json(
      { ok: false, error: "Acesso restrito à administração." },
      { status: 403 }
    );
  }

  const rawText = await request.text().catch(() => "");
  if (rawText.length > MAX_SETTINGS_PAYLOAD_BYTES) {
    return NextResponse.json(
      { ok: false, error: "Payload excede o limite máximo permitido." },
      { status: 413 }
    );
  }

  let parsedJson: unknown = null;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    return NextResponse.json(
      { ok: false, error: "JSON inválido." },
      { status: 400 }
    );
  }

  const parsed = putSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Payload de configuração inválido." },
      { status: 400 }
    );
  }

  const { key, value } = parsed.data;
  const { error } = await ctx.admin
    .from("site_settings")
    .upsert({ key, value }, { onConflict: "key" });

  if (error) {
    return NextResponse.json(
      { ok: false, error: "Não foi possível salvar no Supabase." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, mode: "live" });
}
