/**
 * Sessão de demonstração local (dados fictícios no navegador).
 *
 * Só existe quando o Supabase NÃO está configurado E a variável
 * NEXT_PUBLIC_DEMO_MODE=true foi definida no build. Em qualquer outro caso
 * (inclusive se alguém esquecer as variáveis do Supabase no deploy) o login
 * mostra "indisponível" em vez de abrir um modo de teste.
 *
 * Não há senha fixa no código: a entrada na demonstração é por botão.
 * Em produção, 100% da autenticação ocorre via Supabase Auth + RLS.
 */

export function isDemoModeEnabled(): boolean {
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  return !supabaseConfigured && process.env.NEXT_PUBLIC_DEMO_MODE === "true";
}

export interface DemoSession {
  role: "admin" | "patient";
  email: string;
  name: string;
  loggedInAt: string;
}

interface StoredDemoAdminCreds {
  email: string;
  name: string;
  passwordHash: string;
  isDefaultPassword: boolean;
  updatedAt: string;
}

const DEMO_SESSION_KEY = "dra-leticia-demo-session-v1";
const DEMO_ADMIN_CREDS_KEY = "dra-leticia-demo-admin-creds-v1";
const DEMO_PATIENT_USERS_KEY = "dra-leticia-demo-patient-users-v1";

export const INITIAL_DEMO_ADMIN_EMAIL = "nutricionista@demo.local";
export const INITIAL_DEMO_PATIENT_EMAIL = "paciente@exemplo.com";

/** Entra na demonstração sem senha (só funciona com isDemoModeEnabled()). */
export async function startDemoSession(role: "admin" | "patient"): Promise<DemoSession | null> {
  if (!isDemoModeEnabled()) return null;
  const creds = role === "admin" ? await getDemoAdminCreds() : null;
  const session: DemoSession = {
    role,
    email: role === "admin" ? creds!.email : INITIAL_DEMO_PATIENT_EMAIL,
    name: role === "admin" ? creds!.name : "Paciente Demonstração",
    loggedInAt: new Date().toISOString(),
  };
  setDemoSession(session);
  return session;
}

export async function sha256Hex(text: string): Promise<string> {
  if (typeof window !== "undefined" && window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(text);
    const hashBuffer = await window.crypto.subtle.digest("SHA-256", encoded);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  // Fallback simples caso crypto.subtle não esteja disponível em contexto não-HTTPS
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash << 5) - hash + text.charCodeAt(i);
    hash |= 0;
  }
  return `fallback-${Math.abs(hash)}`;
}

export function evaluatePasswordStrength(password: string): {
  valid: boolean;
  score: number;
  checks: {
    minLength: boolean;
    hasUpper: boolean;
    hasNumber: boolean;
    hasSpecial: boolean;
  };
} {
  const checks = {
    minLength: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password),
  };
  const score = Object.values(checks).filter(Boolean).length;
  return {
    valid: checks.minLength && checks.hasUpper && checks.hasNumber,
    score,
    checks,
  };
}

export async function getDemoAdminCreds(): Promise<StoredDemoAdminCreds> {
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(DEMO_ADMIN_CREDS_KEY);
      if (raw) {
        return JSON.parse(raw) as StoredDemoAdminCreds;
      }
    } catch {
      // noop
    }
  }
  // Sem senha inicial: a demonstração entra por botão. Uma senha só passa a
  // existir se for definida em "Minha Conta & Segurança" dentro da demo.
  const initial: StoredDemoAdminCreds = {
    email: INITIAL_DEMO_ADMIN_EMAIL,
    name: "Dra. Letícia Cabeça (demonstração)",
    passwordHash: "",
    isDefaultPassword: true,
    updatedAt: new Date().toISOString(),
  };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(DEMO_ADMIN_CREDS_KEY, JSON.stringify(initial));
    } catch {
      // noop
    }
  }
  return initial;
}

export async function updateDemoAdminCreds(params: {
  newEmail: string;
  newPassword?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const current = await getDemoAdminCreds();
  const normalizedEmail = params.newEmail.trim().toLowerCase();
  if (!normalizedEmail || !normalizedEmail.includes("@")) {
    return { ok: false, error: "Informe um e-mail válido." };
  }

  let nextHash = current.passwordHash;
  let isDefault = current.isDefaultPassword;

  if (params.newPassword && params.newPassword.trim().length > 0) {
    const strength = evaluatePasswordStrength(params.newPassword);
    if (!strength.valid) {
      return {
        ok: false,
        error:
          "A senha precisa ter pelo menos 8 caracteres, 1 letra maiúscula e 1 número.",
      };
    }
    nextHash = await sha256Hex(params.newPassword);
    isDefault = false;
  }

  const next: StoredDemoAdminCreds = {
    ...current,
    email: normalizedEmail,
    passwordHash: nextHash,
    isDefaultPassword: isDefault,
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== "undefined") {
    window.localStorage.setItem(DEMO_ADMIN_CREDS_KEY, JSON.stringify(next));
    // Atualiza sessão ativa se logada como admin
    const sess = getDemoSession();
    if (sess?.role === "admin") {
      setDemoSession({ ...sess, email: normalizedEmail });
    }
  }

  return { ok: true };
}

export async function registerDemoPatientAccount(params: {
  name: string;
  email: string;
  password: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (!isDemoModeEnabled()) {
    return { ok: false, error: "Cadastro indisponível no momento." };
  }
  const email = params.email.trim().toLowerCase();
  if (!email.includes("@") || params.name.trim().length < 2) {
    return { ok: false, error: "Preencha nome completo e e-mail válido." };
  }
  const strength = evaluatePasswordStrength(params.password);
  if (!strength.valid) {
    return {
      ok: false,
      error:
        "A senha precisa ter pelo menos 8 caracteres, 1 letra maiúscula e 1 número.",
    };
  }

  const hash = await sha256Hex(params.password);
  const existing = loadDemoPatientUsers();
  const filtered = existing.filter((u) => u.email !== email);
  filtered.push({ name: params.name.trim(), email, passwordHash: hash });
  if (typeof window !== "undefined") {
    window.localStorage.setItem(DEMO_PATIENT_USERS_KEY, JSON.stringify(filtered));
  }
  setDemoSession({
    role: "patient",
    email,
    name: params.name.trim(),
    loggedInAt: new Date().toISOString(),
  });
  return { ok: true };
}

function loadDemoPatientUsers(): Array<{
  name: string;
  email: string;
  passwordHash: string;
}> {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(DEMO_PATIENT_USERS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // noop
  }
  return [];
}

export async function authenticateDemoUser(
  emailRaw: string,
  password: string
): Promise<{ ok: boolean; session?: DemoSession; error?: string }> {
  if (!isDemoModeEnabled()) {
    return { ok: false, error: "Login indisponível no momento." };
  }
  const email = emailRaw.trim().toLowerCase();
  const inputHash = await sha256Hex(password);

  // 1. Verifica credenciais da Dra. Letícia (admin) — só se uma senha foi definida na demo
  const adminCreds = await getDemoAdminCreds();
  if (
    adminCreds.passwordHash &&
    email === adminCreds.email &&
    inputHash === adminCreds.passwordHash
  ) {
    const session: DemoSession = {
      role: "admin",
      email: adminCreds.email,
      name: adminCreds.name,
      loggedInAt: new Date().toISOString(),
    };
    setDemoSession(session);
    return { ok: true, session };
  }

  // 2. Verifica pacientes cadastrados localmente no modo demo
  const customPatients = loadDemoPatientUsers();
  const match = customPatients.find(
    (u) => u.email === email && u.passwordHash === inputHash
  );
  if (match) {
    const session: DemoSession = {
      role: "patient",
      email: match.email,
      name: match.name,
      loggedInAt: new Date().toISOString(),
    };
    setDemoSession(session);
    return { ok: true, session };
  }

  return {
    ok: false,
    error: "E-mail ou senha incorretos.",
  };
}

export function getDemoSession(): DemoSession | null {
  if (typeof window === "undefined" || !isDemoModeEnabled()) return null;
  try {
    const raw = window.localStorage.getItem(DEMO_SESSION_KEY);
    if (raw) return JSON.parse(raw) as DemoSession;
  } catch {
    // noop
  }
  return null;
}

export function setDemoSession(session: DemoSession): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session));
  } catch {
    // noop
  }
}

export function clearDemoSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(DEMO_SESSION_KEY);
  } catch {
    // noop
  }
}
