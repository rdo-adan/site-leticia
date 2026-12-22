"use client";

import { useEffect, useState } from "react";
import {
  Bell,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Megaphone,
  QrCode,
  Save,
  ShieldCheck,
  Smartphone,
  UserCircle2,
} from "lucide-react";
import { StudioColorField } from "@/components/admin/StudioColorField";
import { ANNOUNCEMENT_TONES, resolveAnnouncementLook } from "@/lib/studio-colors";
import {
  evaluatePasswordStrength,
  updateDemoAdminCreds,
} from "@/lib/demo-auth";
import {
  DEFAULT_ANNOUNCEMENT,
  DEFAULT_BRAND_PROFILE,
  fetchStudioSetting,
  saveStudioSetting,
  STUDIO_COVER_PRESETS,
  type BrandProfileConfig,
  type TopAnnouncementConfig,
} from "@/lib/studio-store";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { assetPath, cn } from "@/lib/utils";

const ANNOUNCEMENT_PRESETS = (
  Object.keys(ANNOUNCEMENT_TONES) as TopAnnouncementConfig["tone"][]
).map((id) => ({ id, ...ANNOUNCEMENT_TONES[id] }));

interface AdminAccountStudioProps {
  currentLoginEmail: string;
  onLoginEmailUpdated: (email: string) => void;
  onFlashSuccess: (msg: string) => void;
  onFlashError?: (msg: string) => void;
}

export function AdminAccountStudio({
  currentLoginEmail,
  onLoginEmailUpdated,
  onFlashSuccess,
  onFlashError,
}: AdminAccountStudioProps) {
  const supabaseReady = isSupabaseConfigured();
  const [brand, setBrand] = useState<BrandProfileConfig>(DEFAULT_BRAND_PROFILE);
  const [announcement, setAnnouncement] =
    useState<TopAnnouncementConfig>(DEFAULT_ANNOUNCEMENT);
  const [savingProfile, setSavingProfile] = useState(false);

  // Credenciais de login
  const [accEmail, setAccEmail] = useState(currentLoginEmail);
  const [accNewPass, setAccNewPass] = useState("");
  const [accConfirmPass, setAccConfirmPass] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [accError, setAccError] = useState<string | null>(null);
  const [savingCreds, setSavingCreds] = useState(false);

  // Autenticação em 2 Fatores (2FA — Google Authenticator / Authy via Supabase MFA)
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);
  const [mfaEnrolling, setMfaEnrolling] = useState<{
    factorId: string;
    qrCode: string;
    secret: string;
  } | null>(null);
  const [mfaCode, setMfaCode] = useState("");
  const [mfaBusy, setMfaBusy] = useState(false);
  const [mfaError, setMfaError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabaseReady) return;
    const supabase = createClient();
    if (!supabase) return;
    supabase.auth.mfa.listFactors().then(({ data }) => {
      const verified = data?.totp?.find((f) => f.status === "verified");
      if (verified) setMfaFactorId(verified.id);
    });
  }, [supabaseReady]);

  const handleStartEnroll2FA = async () => {
    setMfaError(null);
    const supabase = createClient();
    if (!supabase) return;
    setMfaBusy(true);
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: "Consultório Dra. Letícia",
    });
    setMfaBusy(false);
    if (error || !data) {
      setMfaError(error?.message || "Não foi possível iniciar o 2FA.");
      return;
    }
    setMfaEnrolling({
      factorId: data.id,
      qrCode: data.totp.qr_code,
      secret: data.totp.secret,
    });
  };

  const handleConfirmEnroll2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaEnrolling) return;
    setMfaError(null);
    const supabase = createClient();
    if (!supabase) return;
    setMfaBusy(true);
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId: mfaEnrolling.factorId,
      code: mfaCode.replace(/\s+/g, ""),
    });
    setMfaBusy(false);
    if (error) {
      setMfaError("Código inválido. Confira os 6 dígitos no seu app Authenticator.");
      return;
    }
    setMfaFactorId(mfaEnrolling.factorId);
    setMfaEnrolling(null);
    setMfaCode("");
    onFlashSuccess("Autenticação em 2 Fatores (2FA) ativada com sucesso!");
  };

  const handleDisable2FA = async () => {
    if (!mfaFactorId) return;
    if (
      !window.confirm(
        "Desativar o 2FA (Google Authenticator)? Recomendamos manter ativo para proteção máxima."
      )
    ) {
      return;
    }
    const supabase = createClient();
    if (!supabase) return;
    setMfaBusy(true);
    const { error } = await supabase.auth.mfa.unenroll({ factorId: mfaFactorId });
    setMfaBusy(false);
    if (error) {
      setMfaError(error.message);
      return;
    }
    setMfaFactorId(null);
    onFlashSuccess("2FA removido da conta.");
  };

  useEffect(() => {
    setAccEmail(currentLoginEmail);
  }, [currentLoginEmail]);

  useEffect(() => {
    fetchStudioSetting<BrandProfileConfig>(
      "profile_brand",
      DEFAULT_BRAND_PROFILE
    ).then((res) => {
      if (res && typeof res === "object") {
        setBrand({
          ...DEFAULT_BRAND_PROFILE,
          ...res,
          notifications: {
            ...DEFAULT_BRAND_PROFILE.notifications,
            ...(res.notifications ?? {}),
          },
        });
      }
    });

    fetchStudioSetting<TopAnnouncementConfig>(
      "announcement",
      DEFAULT_ANNOUNCEMENT
    ).then((res) => {
      if (res && typeof res === "object") {
        setAnnouncement({ ...DEFAULT_ANNOUNCEMENT, ...res });
      }
    });
  }, []);

  const handleSaveBrandAndBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    const results = await Promise.all([
      saveStudioSetting("profile_brand", brand),
      saveStudioSetting("announcement", announcement),
    ]);
    setSavingProfile(false);
    if (results.some((r) => !r.ok)) {
      onFlashError?.("Não foi possível salvar no servidor. Confira a conexão e tente de novo.");
      return;
    }
    onFlashSuccess(
      "Perfil profissional, canais, notificações e faixa de aviso da Home atualizados!"
    );
  };

  const handleUpdateCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccError(null);
    const trimmedEmail = accEmail.trim().toLowerCase();
    if (!trimmedEmail.includes("@")) {
      setAccError("Informe um e-mail válido.");
      return;
    }
    if (accNewPass && accNewPass.length < 8) {
      setAccError("A nova senha precisa ter pelo menos 8 caracteres.");
      return;
    }
    if (accNewPass && accNewPass !== accConfirmPass) {
      setAccError("A confirmação da senha não confere.");
      return;
    }

    setSavingCreds(true);
    if (supabaseReady) {
      const supabase = createClient();
      if (supabase) {
        const updatePayload: { email?: string; password?: string } = {};
        if (trimmedEmail !== currentLoginEmail.toLowerCase()) {
          updatePayload.email = trimmedEmail;
        }
        if (accNewPass) {
          updatePayload.password = accNewPass;
        }
        if (Object.keys(updatePayload).length > 0) {
          const { error } = await supabase.auth.updateUser(updatePayload);
          if (error) {
            setAccError(error.message);
            setSavingCreds(false);
            return;
          }
        }
      }
    } else {
      await updateDemoAdminCreds({
        newEmail: trimmedEmail,
        newPassword: accNewPass || undefined,
      });
    }

    onLoginEmailUpdated(trimmedEmail);
    setAccNewPass("");
    setAccConfirmPass("");
    setSavingCreds(false);
    onFlashSuccess("Credenciais de acesso da Dra. Letícia atualizadas!");
  };

  const strength = evaluatePasswordStrength(accNewPass);

  const announcementLook = resolveAnnouncementLook(announcement);

  return (
    <div className="space-y-6">
      <form onSubmit={handleSaveBrandAndBanner} className="space-y-6">
        {/* 1. PERFIL PROFISSIONAL & IDENTIDADE */}
        <div className="rounded-[26px] bg-white p-6 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 font-display text-3xl font-medium text-wine-900">
                <UserCircle2 className="h-6 w-6 text-wine-700" />
                Perfil Profissional & Identidade da Conta
              </h2>
              <p className="mt-0.5 text-xs text-ink-500">
                Personalize como seu nome, CRN, foto, assinatura de PDFs e canais oficiais aparecem na plataforma.
              </p>
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-1.5 rounded-full bg-wine-900 px-5 py-2.5 font-sans text-[10px] font-bold tracking-[0.12em] text-cream-50 uppercase shadow-soft hover:bg-wine-800"
            >
              <Save className="h-3.5 w-3.5" />
              {savingProfile ? "Salvando..." : "Salvar Customizações"}
            </button>
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-12">
            {/* AVATAR PREVIEW */}
            <div className="flex flex-col items-center rounded-2xl border border-cream-200 bg-cream-50/50 p-5 text-center lg:col-span-4">
              <div className="h-28 w-28 overflow-hidden rounded-full border-4 border-white shadow-soft">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={
                    brand.avatarUrl.startsWith("http")
                      ? brand.avatarUrl
                      : assetPath(brand.avatarUrl || "/images/studio/hero-leticia.webp")
                  }
                  alt={brand.displayName}
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <p className="mt-3 font-display text-xl font-medium text-wine-900">
                {brand.displayName}
              </p>
              <p className="text-[11px] font-semibold text-wine-700">
                {brand.crn}
              </p>
              <select
                value={
                  STUDIO_COVER_PRESETS.some((p) => p.url === brand.avatarUrl)
                    ? brand.avatarUrl
                    : ""
                }
                onChange={(e) => {
                  if (e.target.value) {
                    setBrand((b) => ({ ...b, avatarUrl: e.target.value }));
                  }
                }}
                className="mt-3 w-full rounded-xl border border-cream-300 bg-white px-2.5 py-1.5 text-xs"
              >
                {STUDIO_COVER_PRESETS.filter((p) => p.url).map((p) => (
                  <option key={p.url} value={p.url}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            {/* CAMPOS DO PERFIL */}
            <div className="grid gap-3 sm:grid-cols-2 lg:col-span-8">
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold text-wine-900">
                  Nome Completo de Exibição
                </label>
                <input
                  type="text"
                  value={brand.displayName}
                  onChange={(e) =>
                    setBrand((b) => ({ ...b, displayName: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-cream-300 px-3 py-2 text-xs font-semibold text-wine-900"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-wine-900">
                  Título Profissional
                </label>
                <input
                  type="text"
                  value={brand.professionalTitle}
                  onChange={(e) =>
                    setBrand((b) => ({
                      ...b,
                      professionalTitle: e.target.value,
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-cream-300 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-wine-900">
                  Registro CRN
                </label>
                <input
                  type="text"
                  value={brand.crn}
                  onChange={(e) =>
                    setBrand((b) => ({ ...b, crn: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-cream-300 px-3 py-2 text-xs"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold text-wine-900">
                  Assinatura Oficial nos PDFs (Dieta, Relatórios e Recibos)
                </label>
                <input
                  type="text"
                  value={brand.pdfSignature}
                  onChange={(e) =>
                    setBrand((b) => ({ ...b, pdfSignature: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-cream-300 px-3 py-2 text-xs"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold text-wine-900">
                  Mini-Bio / Mensagem de Boas-Vindas
                </label>
                <textarea
                  rows={2}
                  value={brand.miniBio}
                  onChange={(e) =>
                    setBrand((b) => ({ ...b, miniBio: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-cream-300 px-3 py-2 text-xs"
                />
              </div>
            </div>
          </div>
        </div>

        {/* 2. CANAIS OFICIAIS + AVISO GLOBAL NO TOPO DO SITE */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-[26px] bg-white p-6 shadow-card lg:col-span-6">
            <h3 className="flex items-center gap-2 font-display text-2xl font-medium text-wine-900">
              <Globe className="h-5 w-5 text-wine-700" />
              Canais Oficiais & Links
            </h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-[10.5px] font-bold text-wine-900">
                  WhatsApp Business (DDI+DDD+Número)
                </label>
                <input
                  type="text"
                  value={brand.whatsappNumber}
                  onChange={(e) =>
                    setBrand((b) => ({ ...b, whatsappNumber: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-cream-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-[10.5px] font-bold text-wine-900">
                  Instagram
                </label>
                <input
                  type="text"
                  value={brand.instagramHandle}
                  onChange={(e) =>
                    setBrand((b) => ({ ...b, instagramHandle: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-cream-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-[10.5px] font-bold text-wine-900">
                  E-mail Público de Contato
                </label>
                <input
                  type="email"
                  value={brand.publicEmail}
                  onChange={(e) =>
                    setBrand((b) => ({ ...b, publicEmail: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-cream-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-[10.5px] font-bold text-wine-900">
                  Link DietSystem
                </label>
                <input
                  type="url"
                  value={brand.dietsystemUrl}
                  onChange={(e) =>
                    setBrand((b) => ({ ...b, dietsystemUrl: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-cream-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-[10.5px] font-bold text-wine-900">
                  LinkedIn
                </label>
                <input
                  type="url"
                  value={brand.linkedinUrl}
                  onChange={(e) =>
                    setBrand((b) => ({ ...b, linkedinUrl: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-cream-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-[10.5px] font-bold text-wine-900">
                  ORCID / Lattes
                </label>
                <input
                  type="url"
                  value={brand.orcidUrl}
                  onChange={(e) =>
                    setBrand((b) => ({ ...b, orcidUrl: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-cream-300 px-3 py-2 text-xs"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4 rounded-[26px] bg-white p-6 shadow-card lg:col-span-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 font-display text-2xl font-medium text-wine-900">
                <Megaphone className="h-5 w-5 text-wine-700" />
                Faixa de Aviso Global (Topo da Home)
              </h3>
              <label className="inline-flex items-center gap-2 text-xs font-bold text-wine-900">
                <input
                  type="checkbox"
                  checked={announcement.enabled}
                  onChange={(e) =>
                    setAnnouncement((a) => ({
                      ...a,
                      enabled: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-wine-900"
                />
                Ativa
              </label>
            </div>

            <input
              type="text"
              value={announcement.text}
              onChange={(e) =>
                setAnnouncement((a) => ({ ...a, text: e.target.value }))
              }
              placeholder="Texto da faixa de aviso..."
              className="w-full rounded-xl border border-cream-300 px-3 py-2 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={announcement.ctaLabel}
                onChange={(e) =>
                  setAnnouncement((a) => ({ ...a, ctaLabel: e.target.value }))
                }
                placeholder="Botão (ex.: Agendar)"
                className="rounded-xl border border-cream-300 px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={announcement.ctaHref}
                onChange={(e) =>
                  setAnnouncement((a) => ({ ...a, ctaHref: e.target.value }))
                }
                placeholder="/inscricao"
                className="rounded-xl border border-cream-300 px-3 py-2 text-xs"
              />
            </div>

            <StudioColorField
              label="Cores da faixa"
              presets={ANNOUNCEMENT_PRESETS}
              preset={announcement.tone}
              customColors={announcement.customColors}
              onPreset={(tone) =>
                setAnnouncement((a) => ({ ...a, tone, customColors: undefined }))
              }
              onCustom={(customColors) => setAnnouncement((a) => ({ ...a, customColors }))}
            />
            <div
              className={cn(
                "flex flex-wrap items-center justify-center gap-3 rounded-xl px-4 py-2.5 text-xs font-medium",
                announcementLook.className
              )}
              style={announcementLook.style}
            >
              {announcement.text || "Prévia da faixa de aviso"}
              {announcement.ctaLabel && (
                <span
                  className="rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold tracking-[0.1em] uppercase"
                  style={announcementLook.buttonStyle}
                >
                  {announcement.ctaLabel}
                </span>
              )}
            </div>

            {/* PREFERÊNCIAS DE NOTIFICAÇÃO */}
            <div className="border-t border-cream-200 pt-3">
              <p className="flex items-center gap-1.5 text-[11px] font-bold text-wine-900 uppercase">
                <Bell className="h-3.5 w-3.5" />
                Alertas & Notificações
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                {(
                  [
                    ["onNewPayment", "Novo pagamento / Pix"],
                    ["onNewAnamnesis", "Anamnese enviada"],
                    ["onNewLead", "Novo lead / contato"],
                    ["onNewDietComment", "Comentário na dieta"],
                  ] as const
                ).map(([k, label]) => (
                  <label
                    key={k}
                    className="flex items-center gap-2 rounded-xl bg-cream-50 px-3 py-2"
                  >
                    <input
                      type="checkbox"
                      checked={brand.notifications[k]}
                      onChange={(e) =>
                        setBrand((b) => ({
                          ...b,
                          notifications: {
                            ...b.notifications,
                            [k]: e.target.checked,
                          },
                        }))
                      }
                      className="h-4 w-4 accent-wine-900"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* 3. SEGURANÇA: ALTERAR LOGIN E SENHA */}
      <form
        onSubmit={handleUpdateCredentials}
        className="rounded-[26px] border border-wine-900/15 bg-white p-6 shadow-card"
      >
        <h3 className="flex items-center gap-2 font-display text-2xl font-medium text-wine-900">
          <KeyRound className="h-5 w-5 text-wine-700" />
          Segurança: E-mail de Login & Senha da Dra. Letícia
        </h3>
        <p className="mt-1 text-xs text-ink-500">
          {supabaseReady
            ? "Conectado ao Supabase Auth: as alterações atualizam diretamente a sua conta oficial de administradora."
            : "Modo Demo local: atualiza as credenciais protegidas por SHA-256 no navegador."}
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <label className="text-[11px] font-bold text-wine-900">
              E-mail de Acesso *
            </label>
            <input
              type="email"
              required
              value={accEmail}
              onChange={(e) => setAccEmail(e.target.value)}
              className="mt-1 w-full rounded-xl border border-cream-300 px-3 py-2.5 text-xs font-semibold"
            />
          </div>

          <div>
            <label className="text-[11px] font-bold text-wine-900">
              Nova Senha (opcional)
            </label>
            <div className="relative mt-1">
              <input
                type={showPass ? "text" : "password"}
                value={accNewPass}
                onChange={(e) => setAccNewPass(e.target.value)}
                placeholder="Mínimo 8 caracteres"
                className="w-full rounded-xl border border-cream-300 px-3 py-2.5 pr-9 text-xs"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-2.5 top-2.5 text-ink-500"
              >
                {showPass ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {accNewPass && (
              <p
                className={cn(
                  "mt-1 text-[10px] font-bold",
                  strength.score >= 3 ? "text-emerald-700" : "text-amber-700"
                )}
              >
                Força:{" "}
                {strength.score >= 4
                  ? "Forte"
                  : strength.score >= 3
                    ? "Boa"
                    : "Fraca (adicione maiúscula, número ou símbolo)"}
              </p>
            )}
          </div>

          <div>
            <label className="text-[11px] font-bold text-wine-900">
              Confirmar Nova Senha
            </label>
            <input
              type={showPass ? "text" : "password"}
              value={accConfirmPass}
              onChange={(e) => setAccConfirmPass(e.target.value)}
              placeholder="Repita a nova senha"
              className="mt-1 w-full rounded-xl border border-cream-300 px-3 py-2.5 text-xs"
            />
          </div>
        </div>

        {accError && (
          <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
            {accError}
          </p>
        )}

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={savingCreds}
            className="inline-flex items-center gap-2 rounded-full bg-wine-900 px-6 py-2.5 font-sans text-xs font-bold tracking-[0.12em] text-cream-50 uppercase hover:bg-wine-800"
          >
            <ShieldCheck className="h-4 w-4" />
            {savingCreds ? "Atualizando..." : "Atualizar E-mail / Senha"}
          </button>
        </div>
      </form>

      {/* 4. AUTENTICAÇÃO EM 2 FATORES (2FA — GOOGLE AUTHENTICATOR / AUTHY) */}
      {supabaseReady && (
        <div className="rounded-[26px] border border-emerald-700/25 bg-emerald-50/40 p-6 shadow-card">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h3 className="flex items-center gap-2 font-display text-2xl font-medium text-wine-900">
                <Smartphone className="h-5 w-5 text-emerald-800" />
                Verificação em 2 Etapas (2FA — Google Authenticator / Authy)
              </h3>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-ink-700">
                Mesmo que alguém descubra sua senha, ninguém consegue entrar no painel administrativo nem chamar nenhuma API sem o código temporário de 6 dígitos do seu celular.
              </p>
            </div>

            {mfaFactorId ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-1.5 font-sans text-[10px] font-bold text-white uppercase">
                <ShieldCheck className="h-3.5 w-3.5" />
                2FA Ativo · Proteção Máxima
              </span>
            ) : (
              <button
                type="button"
                disabled={mfaBusy}
                onClick={handleStartEnroll2FA}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-800 px-5 py-2.5 font-sans text-[10.5px] font-bold tracking-[0.1em] text-white uppercase shadow-soft hover:bg-emerald-900 disabled:opacity-60"
              >
                <QrCode className="h-4 w-4" />
                {mfaBusy ? "Gerando QR Code..." : "Ativar 2FA no Celular"}
              </button>
            )}
          </div>

          {mfaError && (
            <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
              {mfaError}
            </p>
          )}

          {mfaEnrolling && (
            <form
              onSubmit={handleConfirmEnroll2FA}
              className="mt-5 grid items-center gap-5 rounded-2xl border border-emerald-700/20 bg-white p-5 sm:grid-cols-12"
            >
              <div className="flex flex-col items-center sm:col-span-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={mfaEnrolling.qrCode}
                  alt="QR Code 2FA"
                  className="h-44 w-44 rounded-xl border border-cream-300 bg-white p-2"
                />
                <p className="mt-2 break-all text-center font-mono text-[10px] text-ink-500">
                  Chave manual: {mfaEnrolling.secret}
                </p>
              </div>
              <div className="space-y-3 sm:col-span-8">
                <p className="text-xs font-semibold text-wine-900">
                  1. Abra o <strong>Google Authenticator</strong>, <strong>Authy</strong> ou <strong>Microsoft Authenticator</strong> no celular e escaneie o QR Code ao lado.
                </p>
                <p className="text-xs text-ink-700">
                  2. Digite o código de 6 dígitos que aparece no app para confirmar e ativar o bloqueio:
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={mfaCode}
                    onChange={(e) =>
                      setMfaCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="000000"
                    className="w-36 rounded-xl border border-cream-300 px-4 py-2.5 text-center font-mono text-base font-bold tracking-[0.25em] text-wine-900"
                  />
                  <button
                    type="submit"
                    disabled={mfaBusy || mfaCode.length < 6}
                    className="rounded-full bg-emerald-800 px-5 py-2.5 font-sans text-[11px] font-bold text-white uppercase hover:bg-emerald-900 disabled:opacity-50"
                  >
                    Confirmar e Ativar 2FA
                  </button>
                  <button
                    type="button"
                    onClick={() => setMfaEnrolling(null)}
                    className="text-xs font-semibold text-ink-500 hover:text-wine-900"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            </form>
          )}

          {mfaFactorId && (
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                disabled={mfaBusy}
                onClick={handleDisable2FA}
                className="text-xs font-semibold text-red-700 underline underline-offset-4 hover:text-red-900"
              >
                Desativar 2FA (ex.: troca de celular)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
