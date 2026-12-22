import { parseNumericField, type AnamnesisAnswers } from "@/lib/anamnesis-schema";

/** Dados pessoais que o paciente edita em "Meu perfil". Campo vazio = "". */
export interface PatientProfileFields {
  whatsapp: string;
  birthDate: string;
  profession: string;
  heightCm: string;
  weightKg: string;
  postalCode: string;
  street: string;
  number: string;
  complement: string;
  district: string;
  cityState: string;
}

export interface PatientProfile extends PatientProfileFields {
  /** Link temporário do bucket privado (ou data URL na demonstração). */
  photoUrl: string | null;
}

export type ProfileField = keyof PatientProfileFields;

export const PROFILE_MAX_LENGTH: Record<ProfileField, number> = {
  whatsapp: 30,
  birthDate: 10,
  profession: 120,
  heightCm: 8,
  weightKg: 8,
  postalCode: 12,
  street: 160,
  number: 20,
  complement: 80,
  district: 80,
  cityState: 160,
};

export const PROFILE_FIELDS = Object.keys(PROFILE_MAX_LENGTH) as ProfileField[];

export const EMPTY_PATIENT_PROFILE: PatientProfile = {
  photoUrl: null,
  whatsapp: "",
  birthDate: "",
  profession: "",
  heightCm: "",
  weightKg: "",
  postalCode: "",
  street: "",
  number: "",
  complement: "",
  district: "",
  cityState: "",
};

export const PROFILE_BUCKET = "patient-dossiers";

export const PROFILE_COLUMNS =
  "avatar_path, whatsapp, birth_date, profession, height_cm, weight_kg, address_postal_code, address_street, address_number, address_complement, address_district, city_state";

export interface ProfileRow {
  avatar_path: string | null;
  whatsapp: string | null;
  birth_date: string | null;
  profession: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  address_postal_code: string | null;
  address_street: string | null;
  address_number: string | null;
  address_complement: string | null;
  address_district: string | null;
  city_state: string | null;
}

/** Aceita "165", "165 cm" e "1,65" (metros). */
export function parseHeightCm(raw: string): number | null {
  const n = parseNumericField(raw);
  if (n === null) return null;
  return Math.round((n < 3 ? n * 100 : n) * 10) / 10;
}

export function parseWeightKg(raw: string): number | null {
  const n = parseNumericField(raw);
  return n === null ? null : Math.round(n * 10) / 10;
}

/** Número para exibir no campo, com vírgula. */
function decimal(n: number | null): string {
  return n === null ? "" : String(n).replace(".", ",");
}

export function formatPhone(raw: string): string {
  const br = raw.replace(/\D/g, "").match(/^55(\d{2})(\d{4,5})(\d{4})$/);
  return br ? `+55 (${br[1]}) ${br[2]}-${br[3]}` : raw;
}

const heightOk = (n: number | null) => n !== null && n >= 110 && n <= 235;
const weightOk = (n: number | null) => n !== null && n >= 25 && n <= 350;

/** Campos preenchidos com valor inválido (vazio é sempre aceito). */
export function invalidProfileFields(f: PatientProfileFields): ProfileField[] {
  const invalid = PROFILE_FIELDS.filter((key) => f[key].trim().length > PROFILE_MAX_LENGTH[key]);
  const check = (key: ProfileField, ok: boolean) => {
    if (f[key].trim() && !ok && !invalid.includes(key)) invalid.push(key);
  };
  const digits = f.whatsapp.replace(/\D/g, "").length;
  check("whatsapp", digits >= 10 && digits <= 15);
  check("heightCm", heightOk(parseHeightCm(f.heightCm)));
  check("weightKg", weightOk(parseWeightKg(f.weightKg)));
  const birth = f.birthDate.trim();
  const parsed = new Date(`${birth}T00:00:00Z`);
  check(
    "birthDate",
    /^\d{4}-\d{2}-\d{2}$/.test(birth) &&
      !Number.isNaN(parsed.getTime()) &&
      parsed.toISOString().startsWith(birth) &&
      birth >= "1900-01-01" &&
      parsed.getTime() <= Date.now()
  );
  return invalid;
}

/** O que o questionário já respondeu e serve para o perfil. */
export function profileFromAnamnesis(
  answers: Partial<AnamnesisAnswers> | null | undefined
): Pick<PatientProfileFields, "heightCm" | "weightKg" | "profession"> {
  const height = parseHeightCm(answers?.heightCm ?? "");
  const weight = parseWeightKg(answers?.weightKg ?? "");
  return {
    heightCm: heightOk(height) ? decimal(height) : "",
    weightKg: weightOk(weight) ? decimal(weight) : "",
    profession: (answers?.profession ?? "").trim(),
  };
}

/** Perfil salvo + respostas do questionário nos campos que ainda estão vazios. */
export function mergeWithAnamnesis<T extends PatientProfileFields>(
  profile: T,
  answers: Partial<AnamnesisAnswers> | null | undefined
): T {
  const fallback = profileFromAnamnesis(answers);
  return {
    ...profile,
    heightCm: profile.heightCm || fallback.heightCm,
    weightKg: profile.weightKg || fallback.weightKg,
    profession: profile.profession || fallback.profession,
  };
}

export function rowToProfile(row: ProfileRow, photoUrl: string | null): PatientProfile {
  return {
    photoUrl,
    whatsapp: formatPhone(row.whatsapp ?? ""),
    birthDate: row.birth_date ?? "",
    profession: row.profession ?? "",
    heightCm: decimal(row.height_cm),
    weightKg: decimal(row.weight_kg),
    postalCode: row.address_postal_code ?? "",
    street: row.address_street ?? "",
    number: row.address_number ?? "",
    complement: row.address_complement ?? "",
    district: row.address_district ?? "",
    cityState: row.city_state ?? "",
  };
}

export function profileToRow(f: PatientProfileFields): Omit<ProfileRow, "avatar_path"> {
  const text = (v: string) => v.replace(/\s+/g, " ").trim() || null;
  return {
    whatsapp: f.whatsapp.replace(/\D/g, "") || null,
    birth_date: f.birthDate.trim() || null,
    profession: text(f.profession),
    height_cm: parseHeightCm(f.heightCm),
    weight_kg: parseWeightKg(f.weightKg),
    address_postal_code: text(f.postalCode),
    address_street: text(f.street),
    address_number: text(f.number),
    address_complement: text(f.complement),
    address_district: text(f.district),
    city_state: text(f.cityState),
  };
}

const DEMO_PROFILE_KEY = "dra-leticia-demo-profile-v1";

/** Demonstração: o perfil fica só no navegador. */
export function loadDemoProfile(): PatientProfile {
  try {
    const raw = window.localStorage.getItem(DEMO_PROFILE_KEY);
    if (raw) return { ...EMPTY_PATIENT_PROFILE, ...(JSON.parse(raw) as Partial<PatientProfile>) };
  } catch {
    // noop
  }
  return EMPTY_PATIENT_PROFILE;
}

export function saveDemoProfile(profile: PatientProfile): void {
  try {
    window.localStorage.setItem(DEMO_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // noop
  }
}
