import { NextResponse } from "next/server";
import { notifyAdmin } from "@/lib/admin-notify";
import { leadSchema } from "@/lib/leads-service";
import { checkRateLimit, escapeHtml, getClientIp } from "@/lib/security";
import { absoluteUrl } from "@/lib/site-config";
import { createAdminSupabase } from "@/lib/supabase/admin";

/** POST /api/leads: contato do formulário ou download gratuito. Grava e avisa a Dra. Letícia. */
export async function POST(request: Request) {
  const rl = checkRateLimit("lead-post", getClientIp(request), 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });
  }

  const parsed = leadSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "validation_error" }, { status: 400 });
  }
  const lead = parsed.data;

  const admin = createAdminSupabase();
  if (!admin) {
    return NextResponse.json({ ok: false, error: "unavailable" }, { status: 503 });
  }

  const { data: material } = lead.materialSlug
    ? await admin
        .from("materials")
        .select("id, title")
        .eq("slug", lead.materialSlug)
        .maybeSingle()
    : { data: null };

  const message =
    lead.message || (lead.materialSlug ? `Baixou: ${material?.title ?? lead.materialSlug}` : null);

  const { error } = await admin.from("leads").insert({
    full_name: lead.fullName,
    email: lead.email.toLowerCase(),
    whatsapp: lead.whatsapp || null,
    source: lead.source,
    material_id: material?.id ?? null,
    message,
    lgpd_consent: true,
  });
  if (error) {
    console.error("[leads] falha ao gravar contato", error);
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 });
  }

  if (material) {
    await admin.rpc("increment_material_download", { p_material_id: material.id });
  }

  await notifyAdmin(admin, "onNewLead", {
    subject:
      lead.source === "contact"
        ? `Nova mensagem pelo site — ${lead.fullName}`
        : `Novo contato pelo site — ${lead.fullName}`,
    html: `<p><strong>${escapeHtml(lead.fullName)}</strong><br>E-mail: ${escapeHtml(lead.email)}<br>WhatsApp: ${escapeHtml(lead.whatsapp || "não informado")}</p>${
      message ? `<blockquote>${escapeHtml(message)}</blockquote>` : ""
    }<p><a href="${absoluteUrl("/admin#contatos")}">Ver todos os contatos no painel</a></p>`,
  });

  return NextResponse.json({ ok: true });
}
