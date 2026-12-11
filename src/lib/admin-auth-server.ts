import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";

export async function requireAdminApiContext() {
  const supabase = await createServerSupabase();
  const admin = createAdminSupabase();

  // "preview" só quando o Supabase público nem foi configurado (site estático / demo).
  if (!supabase) {
    return { status: "preview" as const, userId: null, admin: null };
  }

  // Supabase configurado mas sem SUPABASE_SERVICE_ROLE_KEY no servidor: é erro de
  // configuração do deploy, não modo demonstração. Bloqueia em vez de "fingir" sucesso.
  if (!admin) {
    console.error("[admin-auth] SUPABASE_SERVICE_ROLE_KEY ausente no servidor.");
    return { status: "misconfigured" as const, userId: null, admin: null };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { status: "unauthorized" as const, userId: null, admin: null };
  }

  // Se a conta admin tiver 2FA (TOTP) ativo, exige nível AAL2 verificado no servidor
  const { data: aal } = await supabase.auth.mfa
    .getAuthenticatorAssuranceLevel()
    .catch(() => ({ data: null }));

  if (aal && aal.nextLevel === "aal2" && aal.currentLevel !== "aal2") {
    return { status: "mfa_required" as const, userId: user.id, admin: null };
  }

  const { data: profile } = await admin
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role !== "admin") {
    return { status: "forbidden" as const, userId: user.id, admin: null };
  }

  return { status: "ok" as const, userId: user.id, admin };
}
