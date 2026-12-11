import { NextResponse } from "next/server";
import { requireAdminApiContext } from "@/lib/admin-auth-server";

export async function GET() {
  const ctx = await requireAdminApiContext();
  if (ctx.status === "preview") {
    return NextResponse.json({ ok: true, mode: "preview", leads: [] });
  }
  if (ctx.status !== "ok") {
    return NextResponse.json({ ok: false, error: "Acesso restrito." }, { status: 403 });
  }

  const { data, error } = await ctx.admin
    .from("leads")
    .select("id, full_name, email, whatsapp, source, message, created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    return NextResponse.json({ ok: false, error: "Erro ao carregar leads." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, mode: "live", leads: data ?? [] });
}
