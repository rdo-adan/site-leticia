import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";

export async function requireAdminApiContext() {
  const supabase = await createServerSupabase();
  const admin = createAdminSupabase();

  if (!supabase || !admin) {
    return { status: "preview" as const, userId: null, admin: null };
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
