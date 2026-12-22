import { NextResponse } from "next/server";
import { z } from "zod";
import { signProfilePhoto } from "@/lib/patient-photo-server";
import {
  EMPTY_PATIENT_PROFILE,
  invalidProfileFields,
  PROFILE_COLUMNS,
  profileToRow,
  rowToProfile,
  type ProfileRow,
} from "@/lib/patient-profile";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { createServerSupabase } from "@/lib/supabase/server";

const field = z.string().max(200);
const profileSchema = z.object({
  whatsapp: field,
  birthDate: field,
  profession: field,
  heightCm: field,
  weightKg: field,
  postalCode: field,
  street: field,
  number: field,
  complement: field,
  district: field,
  cityState: field,
});

// As duas rotas usam a sessão do próprio paciente (nunca a chave de servidor):
// quem garante que cada um só vê e edita o próprio perfil é o banco (RLS).

export async function GET() {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ ok: true, mode: "preview", profile: EMPTY_PATIENT_PROFILE });
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ ok: false, code: "auth" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("id", user.id)
    .single<ProfileRow>();
  if (error) {
    console.error("[patient-profile] leitura:", error.code);
    return NextResponse.json({ ok: false, code: "server" }, { status: 500 });
  }

  const photoUrl = await signProfilePhoto(supabase, user.id, data.avatar_path);
  return NextResponse.json({ ok: true, mode: "live", profile: rowToProfile(data, photoUrl) });
}

export async function PATCH(request: Request) {
  const rl = checkRateLimit("patient-profile", getClientIp(request), 12, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ ok: false, code: "rate" }, { status: 429 });
  }
  const supabase = await createServerSupabase();
  if (!supabase) return NextResponse.json({ ok: true, mode: "preview" });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ ok: false, code: "auth" }, { status: 401 });
  }

  const parsed = profileSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, code: "invalid", fields: [] }, { status: 400 });
  }
  const fields = invalidProfileFields(parsed.data);
  if (fields.length > 0) {
    return NextResponse.json({ ok: false, code: "invalid", fields }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("profiles")
    .update(profileToRow(parsed.data))
    .eq("id", user.id)
    .select(PROFILE_COLUMNS)
    .single<ProfileRow>();
  if (error) {
    // 23505: o banco só aceita um WhatsApp por conta.
    if (error.code === "23505") {
      return NextResponse.json({ ok: false, code: "whatsapp" }, { status: 409 });
    }
    console.error("[patient-profile] gravação:", error.code);
    return NextResponse.json({ ok: false, code: "server" }, { status: 500 });
  }

  const photoUrl = await signProfilePhoto(supabase, user.id, data.avatar_path);
  return NextResponse.json({ ok: true, mode: "live", profile: rowToProfile(data, photoUrl) });
}
