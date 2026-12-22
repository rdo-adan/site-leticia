import type { SupabaseClient } from "@supabase/supabase-js";
import { PROFILE_BUCKET } from "@/lib/patient-profile";

/**
 * Link temporário (1 hora) da foto de perfil, que fica no bucket privado.
 * Só assina arquivos da pasta do próprio paciente.
 */
export async function signProfilePhoto(
  client: SupabaseClient,
  userId: string,
  path: string | null
): Promise<string | null> {
  if (!path || !path.startsWith(`${userId}/perfil/`)) return null;
  const { data } = await client.storage.from(PROFILE_BUCKET).createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}
