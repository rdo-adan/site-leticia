import { NextResponse } from "next/server";
import { requireAdminApiContext } from "@/lib/admin-auth-server";
import { signProfilePhoto } from "@/lib/patient-photo-server";
import {
  mergeWithAnamnesis,
  PROFILE_COLUMNS,
  rowToProfile,
  type ProfileRow,
} from "@/lib/patient-profile";

/**
 * GET /api/admin/patient-profile?orderId=...
 * Perfil do paciente (foto e dados pessoais), só para a Dra. Letícia. Altura,
 * peso e profissão que ele não preencheu vêm do questionário do pedido.
 */
export async function GET(request: Request) {
  const ctx = await requireAdminApiContext();
  if (ctx.status === "preview") {
    return NextResponse.json({ ok: true, mode: "preview", profile: null });
  }
  if (ctx.status !== "ok") {
    return NextResponse.json({ ok: false, error: "Acesso restrito." }, { status: 403 });
  }

  const orderId = new URL(request.url).searchParams.get("orderId")?.trim();
  if (!orderId || !/^[0-9a-f-]{36}$/i.test(orderId)) {
    return NextResponse.json({ ok: false, error: "orderId inválido." }, { status: 400 });
  }

  const { data: order } = await ctx.admin
    .from("orders")
    .select("user_id")
    .eq("id", orderId)
    .maybeSingle();
  if (!order) {
    return NextResponse.json({ ok: false, error: "Pedido não encontrado." }, { status: 404 });
  }

  const [{ data: row, error }, { data: form }] = await Promise.all([
    ctx.admin
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .eq("id", order.user_id)
      .single<ProfileRow>(),
    ctx.admin.from("anamnesis_forms").select("answers").eq("order_id", orderId).maybeSingle(),
  ]);
  if (error) {
    return NextResponse.json({ ok: false, error: "Erro ao carregar o perfil." }, { status: 500 });
  }

  const photoUrl = await signProfilePhoto(ctx.admin, order.user_id, row.avatar_path);
  return NextResponse.json({
    ok: true,
    mode: "live",
    profile: mergeWithAnamnesis(rowToProfile(row, photoUrl), form?.answers),
  });
}
