import { NextResponse } from "next/server";
import { signProfilePhoto } from "@/lib/patient-photo-server";
import { PROFILE_BUCKET } from "@/lib/patient-profile";
import { checkRateLimit, getClientIp, validateFileMagicBytes } from "@/lib/security";
import { createServerSupabase } from "@/lib/supabase/server";

/** O navegador já manda a foto recortada em 512 px; 2 MB sobra. */
const MAX_BYTES = 2 * 1024 * 1024;

const fail = (code: string, status: number) =>
  NextResponse.json({ ok: false, code }, { status });

type Client = NonNullable<Awaited<ReturnType<typeof createServerSupabase>>>;

/** Troca o caminho da foto no perfil e apaga o arquivo antigo. */
async function replacePhoto(supabase: Client, userId: string, nextPath: string | null) {
  const { data: current, error: readErr } = await supabase
    .from("profiles")
    .select("avatar_path")
    .eq("id", userId)
    .single<{ avatar_path: string | null }>();
  if (readErr) return false;

  const { data: updated, error } = await supabase
    .from("profiles")
    .update({ avatar_path: nextPath })
    .eq("id", userId)
    .select("id");
  if (error || !updated?.length) return false;

  if (current.avatar_path) {
    const { error: removeErr } = await supabase.storage
      .from(PROFILE_BUCKET)
      .remove([current.avatar_path]);
    if (removeErr) console.error("[patient-photo] foto antiga não apagada");
  }
  return true;
}

export async function POST(request: Request) {
  const rl = checkRateLimit("patient-photo", getClientIp(request), 8, 60_000);
  if (!rl.allowed) return fail("rate", 429);

  const supabase = await createServerSupabase();
  if (!supabase) return NextResponse.json({ ok: true, mode: "preview", photoUrl: null });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("auth", 401);

  const file = (await request.formData().catch(() => null))?.get("file");
  if (!(file instanceof File) || file.type !== "image/jpeg" || file.size > MAX_BYTES) {
    return fail("photo", 400);
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  if (!validateFileMagicBytes(buffer, "image/jpeg")) return fail("photo", 400);

  const path = `${user.id}/perfil/${crypto.randomUUID()}.jpg`;
  const bucket = supabase.storage.from(PROFILE_BUCKET);
  const { error } = await bucket.upload(path, buffer, { contentType: "image/jpeg" });
  if (error) return fail("server", 500);

  if (!(await replacePhoto(supabase, user.id, path))) {
    await bucket.remove([path]);
    return fail("server", 500);
  }
  return NextResponse.json({
    ok: true,
    mode: "live",
    photoUrl: await signProfilePhoto(supabase, user.id, path),
  });
}

export async function DELETE(request: Request) {
  const rl = checkRateLimit("patient-photo", getClientIp(request), 8, 60_000);
  if (!rl.allowed) return fail("rate", 429);

  const supabase = await createServerSupabase();
  if (!supabase) return NextResponse.json({ ok: true, mode: "preview" });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("auth", 401);

  if (!(await replacePhoto(supabase, user.id, null))) return fail("server", 500);
  return NextResponse.json({ ok: true, mode: "live" });
}
