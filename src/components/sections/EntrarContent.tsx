"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { LCMonogram } from "@/components/brand/LCMonogram";
import { SectionEyebrow } from "@/components/ui/EditorialElements";
import {
  authenticateDemoUser,
  clearDemoSession,
  evaluatePasswordStrength,
  getDemoSession,
  isDemoModeEnabled,
  registerDemoPatientAccount,
  startDemoSession,
  type DemoSession,
} from "@/lib/demo-auth";
import { useLanguage, type Locale } from "@/lib/i18n/context";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type AuthTab = "password" | "magic" | "signup" | "reset";

const COPY: Record<
  Locale,
  {
    backHome: string;
    eyebrow: string;
    title: string;
    subtitle: string;
    tabs: {
      password: string;
      magic: string;
      signup: string;
    };
    nameLabel: string;
    emailLabel: string;
    passwordLabel: string;
    forgotPassword: string;
    backToLogin: string;
    signInBtn: string;
    sendMagicBtn: string;
    createAccountBtn: string;
    sendResetBtn: string;
    resetTitle: string;
    resetSubtitle: string;
    magicSent: string;
    resetSent: string;
    signupSent: string;
    alreadyLoggedTitle: string;
    goToPortal: string;
    signOut: string;
    securityNote: string;
  }
> = {
  "pt-BR": {
    backHome: "Voltar ao site",
    eyebrow: "Acesso Seguro",
    title: "Entrar na Plataforma",
    subtitle:
      "Informe seu e-mail e senha para abrir sua área privada com segurança.",
    tabs: {
      password: "E-mail e senha",
      magic: "Link mágico",
      signup: "Criar conta",
    },
    nameLabel: "Nome completo",
    emailLabel: "E-mail",
    passwordLabel: "Senha",
    forgotPassword: "Esqueci minha senha",
    backToLogin: "Voltar para o login",
    signInBtn: "Entrar na minha conta",
    sendMagicBtn: "Enviar link seguro no e-mail",
    createAccountBtn: "Criar conta de paciente",
    sendResetBtn: "Enviar link para redefinir senha",
    resetTitle: "Redefinir senha",
    resetSubtitle:
      "Informe seu e-mail cadastrado para receber um link seguro de redefinição.",
    magicSent:
      "Link de acesso enviado! Verifique sua caixa de entrada e spam para entrar sem senha.",
    resetSent:
      "Se existir uma conta com este e-mail, enviamos as instruções para criar uma nova senha.",
    signupSent:
      "Conta criada! Confira seu e-mail para confirmar o cadastro ou faça login agora.",
    alreadyLoggedTitle: "Você já está conectado",
    goToPortal: "Acessar meu painel",
    signOut: "Sair desta conta",
    securityNote:
      "Conexão protegida · Isolamento estrito de prontuários e faturas (LGPD).",
  },
  "en-US": {
    backHome: "Back to home",
    eyebrow: "Secure Access",
    title: "Sign in to the Platform",
    subtitle:
      "Sign in with your email and password to access your private portal.",
    tabs: {
      password: "Email & password",
      magic: "Magic link",
      signup: "Create account",
    },
    nameLabel: "Full name",
    emailLabel: "Email",
    passwordLabel: "Password",
    forgotPassword: "Forgot password?",
    backToLogin: "Back to sign in",
    signInBtn: "Sign in",
    sendMagicBtn: "Send magic login link",
    createAccountBtn: "Create patient account",
    sendResetBtn: "Send password reset link",
    resetTitle: "Reset password",
    resetSubtitle: "Enter your account email to receive a secure reset link.",
    magicSent: "Sign-in link sent! Please check your inbox and spam folder.",
    resetSent:
      "If an account exists for this email, we sent instructions to set a new password.",
    signupSent: "Account created! Please check your email or sign in now.",
    alreadyLoggedTitle: "You are already signed in",
    goToPortal: "Open my portal",
    signOut: "Sign out",
    securityNote: "Protected connection · Strict clinical & billing privacy.",
  },
  "es-ES": {
    backHome: "Volver al inicio",
    eyebrow: "Acceso Seguro",
    title: "Acceder a la Plataforma",
    subtitle:
      "Inicia sesión con tu correo y contraseña para acceder a tu área privada.",
    tabs: {
      password: "Correo y contraseña",
      magic: "Enlace mágico",
      signup: "Crear cuenta",
    },
    nameLabel: "Nombre completo",
    emailLabel: "Correo electrónico",
    passwordLabel: "Contraseña",
    forgotPassword: "¿Olvidaste tu contraseña?",
    backToLogin: "Volver al acceso",
    signInBtn: "Iniciar sesión",
    sendMagicBtn: "Enviar enlace seguro al correo",
    createAccountBtn: "Crear cuenta de paciente",
    sendResetBtn: "Enviar enlace de recuperación",
    resetTitle: "Restablecer contraseña",
    resetSubtitle:
      "Introduce tu correo registrado para recibir un enlace seguro.",
    magicSent: "¡Enlace enviado! Revisa tu bandeja de entrada y spam.",
    resetSent:
      "Si existe una cuenta con este correo, hemos enviado las instrucciones.",
    signupSent: "¡Cuenta creada! Revisa tu correo o inicia sesión ahora.",
    alreadyLoggedTitle: "Ya has iniciado sesión",
    goToPortal: "Ir a mi panel",
    signOut: "Cerrar sesión",
    securityNote: "Conexión protegida · Aislamiento estricto de datos clínicos.",
  },
};

export function EntrarContent() {
  const router = useRouter();
  const { locale } = useLanguage();
  const ui = COPY[locale];
  const supabaseReady = isSupabaseConfigured();
  const demoMode = isDemoModeEnabled();
  // Sem Supabase e sem modo demonstração ligado: login fica indisponível
  // (nunca cai num "modo teste" por esquecimento de variável no deploy).
  const loginUnavailable = !supabaseReady && !demoMode;

  const [tab, setTab] = useState<AuthTab>("password");
  // Redefinição de senha: o link do e-mail volta para /entrar já logado
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const [activeSession, setActiveSession] = useState<DemoSession | null>(null);
  const [mfaPendingFactorId, setMfaPendingFactorId] = useState<string | null>(null);
  const [mfaCodeInput, setMfaCodeInput] = useState("");
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState<number>(0);

  // Verifica se já existe sessão ativa (Supabase ou Demo)
  useEffect(() => {
    if (!supabaseReady) {
      setActiveSession(getDemoSession());
      return;
    }

    const supabase = createClient();
    if (!supabase) return;

    const fromResetLink =
      new URLSearchParams(window.location.search).get("redefinir") === "1";
    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setRecoveryMode(true);
    });

    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      if (fromResetLink) {
        setRecoveryMode(true);
        return;
      }
      const { data: profile } = await supabase
        .from("profiles")
        .select("role, full_name")
        .eq("id", user.id)
        .maybeSingle();

      setActiveSession({
        role: profile?.role === "admin" ? "admin" : "patient",
        email: user.email ?? "",
        name: profile?.full_name || user.email || "",
        loggedInAt: new Date().toISOString(),
      });
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [supabaseReady]);

  const handleSetNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const strength = evaluatePasswordStrength(newPassword);
    if (!strength.valid) {
      setError("A senha precisa ter pelo menos 8 caracteres, 1 letra maiúscula e 1 número.");
      return;
    }
    const supabase = createClient();
    if (!supabase) return;
    setLoading(true);
    const { error: updErr } = await supabase.auth.updateUser({ password: newPassword });
    setLoading(false);
    if (updErr) {
      setError("Não foi possível salvar a nova senha. Peça um novo link e tente de novo.");
      return;
    }
    setRecoveryMode(false);
    setNewPassword("");
    window.history.replaceState(null, "", "/entrar");
    setInfoMessage("Senha atualizada! Você já está conectado(a).");
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();
      router.push(profile?.role === "admin" ? "/admin" : "/paciente");
    }
  };

  const passwordStrength = evaluatePasswordStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setLoading(true);

    const normalizedEmail = email.trim().toLowerCase();

    // =====================================================================
    // MODO PRODUÇÃO (SUPABASE AUTH REAL)
    // =====================================================================
    if (supabaseReady) {
      const supabase = createClient();
      if (!supabase) {
        setLoading(false);
        return;
      }

      if (tab === "magic") {
        const { error: otpErr } = await supabase.auth.signInWithOtp({
          email: normalizedEmail,
          options: { emailRedirectTo: `${window.location.origin}/paciente` },
        });
        setLoading(false);
        if (otpErr) {
          setError("Não foi possível enviar o link mágico. Confira o e-mail.");
        } else {
          setInfoMessage(ui.magicSent);
        }
        return;
      }

      if (tab === "reset") {
        const { error: resetErr } = await supabase.auth.resetPasswordForEmail(
          normalizedEmail,
          { redirectTo: `${window.location.origin}/entrar?redefinir=1` }
        );
        setLoading(false);
        if (resetErr) {
          setError("Não foi possível enviar o e-mail de redefinição.");
        } else {
          setInfoMessage(ui.resetSent);
        }
        return;
      }

      if (tab === "signup") {
        if (!passwordStrength.valid) {
          setLoading(false);
          setError(
            "Crie uma senha com pelo menos 8 caracteres, 1 letra maiúscula e 1 número."
          );
          return;
        }
        const { error: signUpErr } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            data: { full_name: name.trim() },
            emailRedirectTo: `${window.location.origin}/paciente`,
          },
        });
        setLoading(false);
        if (signUpErr) {
          setError("Não foi possível criar a conta. Verifique se este e-mail já está cadastrado.");
        } else {
          setInfoMessage(ui.signupSent);
        }
        return;
      }

      // Proteção local anti força bruta (além do rate limit nativo do Supabase)
      if (Date.now() < lockedUntil) {
        const secs = Math.ceil((lockedUntil - Date.now()) / 1000);
        setLoading(false);
        setError(`Muitas tentativas incorretas. Aguarde ${secs}s antes de tentar novamente.`);
        return;
      }

      // Login E-mail + Senha (detecta automaticamente perfil e 2FA!)
      const { data: authData, error: signInErr } =
        await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

      if (signInErr || !authData.user) {
        const nextFails = failedAttempts + 1;
        setFailedAttempts(nextFails);
        if (nextFails >= 5) {
          setLockedUntil(Date.now() + 30_000);
          setFailedAttempts(0);
        }
        setLoading(false);
        setError("E-mail ou senha incorretos. Confira seus dados e tente novamente.");
        return;
      }

      setFailedAttempts(0);

      // Se a conta tiver 2FA (TOTP) ativo, exige o código de 6 dígitos antes de liberar acesso
      const { data: aal } = await supabase.auth.mfa
        .getAuthenticatorAssuranceLevel()
        .catch(() => ({ data: null }));

      if (aal && aal.nextLevel === "aal2" && aal.currentLevel !== "aal2") {
        const { data: factors } = await supabase.auth.mfa.listFactors();
        const totp = factors?.totp?.find((f) => f.status === "verified");
        if (totp) {
          setMfaPendingFactorId(totp.id);
          setLoading(false);
          return;
        }
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", authData.user.id)
        .maybeSingle();

      setLoading(false);
      if (profile?.role === "admin") {
        router.push("/admin");
      } else {
        router.push("/paciente");
      }
      return;
    }

    // =====================================================================
    // MODO DEMONSTRAÇÃO LOCAL (SEM SUPABASE NO .ENV.LOCAL)
    // =====================================================================
    if (tab === "magic") {
      setLoading(false);
      setInfoMessage(
        "Na demonstração, use os botões abaixo para ver o painel."
      );
      return;
    }

    if (tab === "reset") {
      setLoading(false);
      setInfoMessage(
        "No Modo Demonstração, a Dra. Letícia pode alterar o login e a senha diretamente na aba 'Minha Conta & Segurança' dentro do painel."
      );
      return;
    }

    if (tab === "signup") {
      const reg = await registerDemoPatientAccount({
        name,
        email: normalizedEmail,
        password,
      });
      setLoading(false);
      if (!reg.ok) {
        setError(reg.error || "Não foi possível criar a conta.");
      } else {
        router.push("/paciente");
      }
      return;
    }

    const res = await authenticateDemoUser(normalizedEmail, password);
    setLoading(false);
    if (!res.ok || !res.session) {
      setError(res.error || "Credenciais inválidas.");
      return;
    }

    if (res.session.role === "admin") {
      router.push("/admin");
    } else {
      router.push("/paciente");
    }
  };

  const handleSignOut = async () => {
    if (supabaseReady) {
      const supabase = createClient();
      if (supabase) await supabase.auth.signOut();
    } else {
      clearDemoSession();
    }
    setActiveSession(null);
  };

  const enterDemo = async (who: "admin" | "patient") => {
    const session = await startDemoSession(who);
    if (!session) return;
    router.push(who === "admin" ? "/admin" : "/paciente");
  };

  return (
    <section className="bg-cream-editorial py-12 sm:py-20">
      <div className="mx-auto max-w-lg px-4 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold tracking-[0.12em] text-wine-900 uppercase hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {ui.backHome}
        </Link>

        <div className="mt-6 rounded-[30px] bg-white p-7 shadow-card sm:p-10">
          <div className="flex items-center justify-between gap-3">
            <SectionEyebrow label={ui.eyebrow} />
            <span className="flex h-10 w-12 items-center justify-center rounded-xl bg-cream-50 ring-1 ring-cream-200">
              <LCMonogram tone="wine" weight={10} className="h-7 w-10" />
            </span>
          </div>

          {loginUnavailable ? (
            <div className="mt-6 space-y-3">
              <h1 className="font-display text-3xl font-medium text-wine-900">
                Acesso temporariamente indisponível
              </h1>
              <p className="text-sm leading-relaxed text-ink-700">
                A área de login está em manutenção. Se você já é paciente, fale com a
                Dra. Letícia pelo WhatsApp que ela te ajuda.
              </p>
            </div>
          ) : recoveryMode ? (
            <form onSubmit={handleSetNewPassword} className="mt-5 space-y-4">
              <h1 className="font-display text-3xl font-medium text-wine-900">
                Crie sua nova senha
              </h1>
              <p className="text-xs leading-relaxed text-ink-700">
                Use pelo menos 8 caracteres, com 1 letra maiúscula e 1 número.
              </p>
              {error && (
                <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
                  {error}
                </p>
              )}
              <input
                type="password"
                required
                autoComplete="new-password"
                autoFocus
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Nova senha"
                className="w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-wine-900 py-3.5 font-sans text-xs font-bold tracking-[0.14em] text-cream-50 uppercase shadow-soft hover:bg-wine-800 disabled:opacity-60"
              >
                {loading ? "Salvando..." : "Salvar nova senha"}
              </button>
            </form>
          ) : mfaPendingFactorId ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setError(null);
                setLoading(true);
                const supabase = createClient();
                if (!supabase) return;
                const { error: mfaErr } =
                  await supabase.auth.mfa.challengeAndVerify({
                    factorId: mfaPendingFactorId,
                    code: mfaCodeInput.replace(/\s+/g, ""),
                  });
                if (mfaErr) {
                  setLoading(false);
                  setError("Código 2FA inválido. Confira os 6 dígitos no app Authenticator.");
                  return;
                }
                const {
                  data: { user },
                } = await supabase.auth.getUser();
                const { data: profile } = user
                  ? await supabase
                      .from("profiles")
                      .select("role")
                      .eq("id", user.id)
                      .maybeSingle()
                  : { data: null };
                setLoading(false);
                router.push(profile?.role === "admin" ? "/admin" : "/paciente");
              }}
              className="mt-5 space-y-4"
            >
              <h1 className="font-display text-3xl font-medium text-wine-900">
                Verificação em 2 Etapas (2FA)
              </h1>
              <p className="text-xs leading-relaxed text-ink-700">
                Digite o código temporário de 6 dígitos gerado no seu aplicativo Authenticator (Google Authenticator / Authy).
              </p>
              {error && (
                <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
                  {error}
                </p>
              )}
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                autoFocus
                value={mfaCodeInput}
                onChange={(e) =>
                  setMfaCodeInput(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="000000"
                className="w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3.5 text-center font-mono text-xl font-bold tracking-[0.35em] text-wine-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || mfaCodeInput.length < 6}
                className="w-full rounded-full bg-wine-900 py-3.5 font-sans text-xs font-bold tracking-[0.14em] text-cream-50 uppercase shadow-soft hover:bg-wine-800 disabled:opacity-60"
              >
                {loading ? "Verificando..." : "Confirmar Código e Entrar"}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const supabase = createClient();
                  await supabase?.auth.signOut();
                  setMfaPendingFactorId(null);
                  setMfaCodeInput("");
                  setError(null);
                }}
                className="w-full text-center text-xs font-semibold text-ink-500 hover:text-wine-900"
              >
                Cancelar e voltar ao login
              </button>
            </form>
          ) : activeSession ? (
            <div className="mt-6 space-y-5">
              <div>
                <h1 className="font-display text-3xl font-medium text-wine-900 sm:text-4xl">
                  {ui.alreadyLoggedTitle}
                </h1>
                <p className="mt-2 text-sm text-ink-700">
                  Conectado como <strong>{activeSession.name}</strong> (
                  {activeSession.email}) ·{" "}
                  <span className="font-semibold text-wine-900">
                    {activeSession.role === "admin"
                      ? "Consultório da Nutricionista"
                      : "Área do Paciente"}
                  </span>
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <Link
                  href={activeSession.role === "admin" ? "/admin" : "/paciente"}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-wine-900 px-6 py-3.5 font-sans text-xs font-semibold tracking-[0.12em] text-cream-50 uppercase shadow-soft transition-colors hover:bg-wine-800"
                >
                  {ui.goToPortal}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-wine-900/20 px-5 py-3 font-sans text-xs font-semibold text-wine-900 uppercase hover:bg-cream-100"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  {ui.signOut}
                </button>
              </div>
            </div>
          ) : (
            <>
              <h1 className="mt-4 font-display text-4xl font-medium text-wine-900">
                {tab === "reset" ? ui.resetTitle : ui.title}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-700">
                {tab === "reset" ? ui.resetSubtitle : ui.subtitle}
              </p>

              {/* Abas */}
              {tab !== "reset" && (
                <div className="mt-6 grid grid-cols-3 rounded-full bg-cream-100 p-1">
                  {(["password", "magic", "signup"] as const).map((tKey) => (
                    <button
                      key={tKey}
                      type="button"
                      onClick={() => {
                        setTab(tKey);
                        setError(null);
                        setInfoMessage(null);
                      }}
                      className={cn(
                        "rounded-full py-2 font-sans text-[10.5px] font-semibold uppercase transition-all",
                        tab === tKey
                          ? "bg-wine-900 text-cream-50 shadow-xs"
                          : "text-ink-700 hover:text-wine-900"
                      )}
                    >
                      {ui.tabs[tKey]}
                    </button>
                  ))}
                </div>
              )}

              {infoMessage && (
                <div className="mt-5 flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-medium text-emerald-900">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <span>{infoMessage}</span>
                </div>
              )}

              {error && (
                <p className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
                  {error}
                </p>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {tab === "signup" && (
                  <div>
                    <label className="block font-sans text-xs font-semibold text-wine-900">
                      {ui.nameLabel}
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Seu nome completo"
                      className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="block font-sans text-xs font-semibold text-wine-900">
                    {ui.emailLabel}
                  </label>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="voce@email.com"
                    className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
                  />
                </div>

                {(tab === "password" || tab === "signup") && (
                  <div>
                    <div className="flex items-center justify-between">
                      <label className="block font-sans text-xs font-semibold text-wine-900">
                        {ui.passwordLabel}
                      </label>
                      {tab === "password" && (
                        <button
                          type="button"
                          onClick={() => {
                            setTab("reset");
                            setError(null);
                            setInfoMessage(null);
                          }}
                          className="font-sans text-[11px] font-semibold text-wine-700 hover:underline"
                        >
                          {ui.forgotPassword}
                        </button>
                      )}
                    </div>
                    <div className="relative mt-1.5">
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        autoComplete={
                          tab === "signup" ? "new-password" : "current-password"
                        }
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-2xl border border-cream-300 bg-cream-50/50 py-3 pr-11 pl-4 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        aria-label="Mostrar ou ocultar senha"
                        className="absolute top-1/2 right-3 -translate-y-1/2 p-1 text-ink-500 hover:text-wine-900"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>

                    {tab === "signup" && password.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2 text-[10.5px]">
                        <span
                          className={
                            passwordStrength.checks.minLength
                              ? "text-emerald-700"
                              : "text-ink-500"
                          }
                        >
                          {passwordStrength.checks.minLength ? "✓" : "•"} 8+
                          caracteres
                        </span>
                        <span
                          className={
                            passwordStrength.checks.hasUpper
                              ? "text-emerald-700"
                              : "text-ink-500"
                          }
                        >
                          {passwordStrength.checks.hasUpper ? "✓" : "•"} 1
                          maiúscula
                        </span>
                        <span
                          className={
                            passwordStrength.checks.hasNumber
                              ? "text-emerald-700"
                              : "text-ink-500"
                          }
                        >
                          {passwordStrength.checks.hasNumber ? "✓" : "•"} 1
                          número
                        </span>
                      </div>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-wine-900 px-6 py-3.5 font-sans text-xs font-semibold tracking-[0.12em] text-cream-50 uppercase shadow-soft transition-colors hover:bg-wine-800 disabled:opacity-60"
                >
                  {tab === "magic" ? (
                    <Mail className="h-4 w-4" />
                  ) : tab === "signup" ? (
                    <UserPlus className="h-4 w-4" />
                  ) : (
                    <KeyRound className="h-4 w-4" />
                  )}
                  {tab === "password"
                    ? ui.signInBtn
                    : tab === "magic"
                      ? ui.sendMagicBtn
                      : tab === "signup"
                        ? ui.createAccountBtn
                        : ui.sendResetBtn}
                </button>

                {tab === "reset" && (
                  <button
                    type="button"
                    onClick={() => {
                      setTab("password");
                      setError(null);
                      setInfoMessage(null);
                    }}
                    className="w-full text-center font-sans text-xs font-semibold text-wine-900 hover:underline"
                  >
                    {ui.backToLogin}
                  </button>
                )}
              </form>

              {/* Atalho do Modo Demonstração: só aparece com NEXT_PUBLIC_DEMO_MODE=true e sem Supabase */}
              {demoMode && (
                <div className="mt-6 rounded-2xl border border-wine-900/15 bg-cream-50 p-4">
                  <p className="inline-flex items-center gap-1.5 font-sans text-[10px] font-bold tracking-[0.14em] text-wine-900 uppercase">
                    <Sparkles className="h-3.5 w-3.5" />
                    Demonstração (dados fictícios)
                  </p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => enterDemo("admin")}
                      className="rounded-xl border border-wine-900/20 bg-white px-3 py-2 text-left text-[11px] font-bold text-wine-900 transition-colors hover:border-wine-900"
                    >
                      Ver painel da nutricionista
                    </button>
                    <button
                      type="button"
                      onClick={() => enterDemo("patient")}
                      className="rounded-xl border border-wine-900/20 bg-white px-3 py-2 text-left text-[11px] font-bold text-wine-900 transition-colors hover:border-wine-900"
                    >
                      Ver área do paciente
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-[11px] text-ink-500">
            <ShieldCheck className="h-3.5 w-3.5 text-wine-900" />
            {ui.securityNote}
          </p>
        </div>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[11px] text-ink-600">
          <Lock className="h-3 w-3 text-wine-900" />
          Ainda não escolheu seu plano?{" "}
          <Link href="/inscricao" className="font-semibold text-wine-900 underline">
            Fazer inscrição agora
          </Link>
        </p>
      </div>
    </section>
  );
}
