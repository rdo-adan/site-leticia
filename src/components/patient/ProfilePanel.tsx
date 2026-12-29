"use client";

import { useRef, useState } from "react";
import { Camera, Save, Trash2 } from "lucide-react";
import { PersonAvatar } from "@/components/panel/PersonAvatar";
import {
  type PatientProfileState,
  type ProfileErrorCode,
  type ProfileResult,
} from "@/components/patient/usePatientProfile";
import { type AnamnesisAnswers } from "@/lib/anamnesis-schema";
import { type Locale } from "@/lib/i18n/context";
import {
  invalidProfileFields,
  mergeWithAnamnesis,
  PROFILE_FIELDS,
  PROFILE_MAX_LENGTH,
  profileFromAnamnesis,
  type PatientProfile,
  type PatientProfileFields,
  type ProfileField,
} from "@/lib/patient-profile";
import { cn } from "@/lib/utils";

interface ProfileCopy {
  photoTitle: string;
  photoHint: string;
  addPhoto: string;
  changePhoto: string;
  removePhoto: string;
  privacy: string;
  personalTitle: string;
  accountHint: string;
  addressTitle: string;
  fromAnamnesis: string;
  anamnesisHint: string;
  fields: Record<ProfileField, string>;
  invalid: Partial<Record<ProfileField, string>>;
  save: string;
  saving: string;
  saved: string;
  photoSaved: string;
  photoRemoved: string;
  loading: string;
  retry: string;
  errors: Record<ProfileErrorCode, string>;
}

const COPY: Record<Locale, ProfileCopy> = {
  "pt-BR": {
    photoTitle: "Sua foto",
    photoHint: "JPG, PNG ou WebP. A foto é recortada em quadrado, pelo centro.",
    addPhoto: "Adicionar foto",
    changePhoto: "Trocar foto",
    removePhoto: "Remover foto",
    privacy: "Só você e a Dra. Letícia veem sua foto e seus dados.",
    personalTitle: "Dados pessoais",
    accountHint: "Para corrigir seu nome ou e-mail, fale com a Dra. Letícia pelo WhatsApp.",
    addressTitle: "Endereço",
    fromAnamnesis: "Do questionário",
    anamnesisHint:
      "Altura, peso e profissão vêm do seu questionário. Você pode atualizar aqui; as respostas do questionário não mudam.",
    fields: {
      whatsapp: "Telefone / WhatsApp",
      birthDate: "Data de nascimento",
      profession: "Profissão",
      heightCm: "Altura (cm)",
      weightKg: "Peso atual (kg)",
      postalCode: "CEP",
      street: "Rua / Avenida",
      number: "Número",
      complement: "Complemento",
      district: "Bairro",
      cityState: "Cidade / Estado",
    },
    invalid: {
      whatsapp: "Informe o número com DDD.",
      birthDate: "Informe uma data válida.",
      heightCm: "Informe uma altura entre 110 e 235 cm.",
      weightKg: "Informe um peso entre 25 e 350 kg.",
    },
    save: "Salvar perfil",
    saving: "Salvando...",
    saved: "Perfil salvo.",
    photoSaved: "Foto atualizada.",
    photoRemoved: "Foto removida.",
    loading: "Carregando seu perfil...",
    retry: "Tentar de novo",
    errors: {
      auth: "Sua sessão expirou. Entre de novo para salvar.",
      invalid: "Confira os campos destacados.",
      whatsapp: "Não foi possível usar este telefone. Confira o número ou fale com a Dra. Letícia.",
      photo: "Não foi possível abrir essa imagem. Tente outra em JPG, PNG ou WebP.",
      rate: "Muitas tentativas seguidas. Aguarde um minuto.",
      network: "Sem conexão. Nada foi salvo; tente de novo em instantes.",
      server: "Não foi possível concluir agora. Tente de novo em instantes.",
    },
  },
  "en-US": {
    photoTitle: "Your photo",
    photoHint: "JPG, PNG or WebP. The photo is cropped to a centered square.",
    addPhoto: "Add photo",
    changePhoto: "Change photo",
    removePhoto: "Remove photo",
    privacy: "Only you and Dr. Letícia can see your photo and details.",
    personalTitle: "Personal details",
    accountHint: "To correct your name or email, message Dr. Letícia on WhatsApp.",
    addressTitle: "Address",
    fromAnamnesis: "From questionnaire",
    anamnesisHint:
      "Height, weight and occupation come from your questionnaire. You can update them here; your questionnaire answers stay the same.",
    fields: {
      whatsapp: "Phone / WhatsApp",
      birthDate: "Date of birth",
      profession: "Occupation",
      heightCm: "Height (cm)",
      weightKg: "Current weight (kg)",
      postalCode: "Postal code",
      street: "Street",
      number: "Number",
      complement: "Apt / Unit",
      district: "District",
      cityState: "City / State",
    },
    invalid: {
      whatsapp: "Enter the number with area code.",
      birthDate: "Enter a valid date.",
      heightCm: "Enter a height between 110 and 235 cm.",
      weightKg: "Enter a weight between 25 and 350 kg.",
    },
    save: "Save profile",
    saving: "Saving...",
    saved: "Profile saved.",
    photoSaved: "Photo updated.",
    photoRemoved: "Photo removed.",
    loading: "Loading your profile...",
    retry: "Try again",
    errors: {
      auth: "Your session expired. Sign in again to save.",
      invalid: "Check the highlighted fields.",
      whatsapp: "This phone number can't be used. Check it or message Dr. Letícia.",
      photo: "We couldn't open that image. Try another JPG, PNG or WebP.",
      rate: "Too many attempts. Wait a minute.",
      network: "No connection. Nothing was saved; try again shortly.",
      server: "We couldn't finish that now. Try again shortly.",
    },
  },
  "es-ES": {
    photoTitle: "Tu foto",
    photoHint: "JPG, PNG o WebP. La foto se recorta en cuadrado, por el centro.",
    addPhoto: "Añadir foto",
    changePhoto: "Cambiar foto",
    removePhoto: "Quitar foto",
    privacy: "Solo tú y la Dra. Letícia ven tu foto y tus datos.",
    personalTitle: "Datos personales",
    accountHint: "Para corregir tu nombre o correo, escribe a la Dra. Letícia por WhatsApp.",
    addressTitle: "Dirección",
    fromAnamnesis: "Del cuestionario",
    anamnesisHint:
      "Altura, peso y profesión vienen de tu cuestionario. Puedes actualizarlos aquí; las respuestas del cuestionario no cambian.",
    fields: {
      whatsapp: "Teléfono / WhatsApp",
      birthDate: "Fecha de nacimiento",
      profession: "Profesión",
      heightCm: "Altura (cm)",
      weightKg: "Peso actual (kg)",
      postalCode: "Código postal",
      street: "Calle / Avenida",
      number: "Número",
      complement: "Piso / Puerta",
      district: "Barrio",
      cityState: "Ciudad / Provincia",
    },
    invalid: {
      whatsapp: "Indica el número con prefijo.",
      birthDate: "Indica una fecha válida.",
      heightCm: "Indica una altura entre 110 y 235 cm.",
      weightKg: "Indica un peso entre 25 y 350 kg.",
    },
    save: "Guardar perfil",
    saving: "Guardando...",
    saved: "Perfil guardado.",
    photoSaved: "Foto actualizada.",
    photoRemoved: "Foto eliminada.",
    loading: "Cargando tu perfil...",
    retry: "Intentar de nuevo",
    errors: {
      auth: "Tu sesión caducó. Vuelve a entrar para guardar.",
      invalid: "Revisa los campos marcados.",
      whatsapp: "No se puede usar este teléfono. Revísalo o escribe a la Dra. Letícia.",
      photo: "No pudimos abrir esa imagen. Prueba con otra en JPG, PNG o WebP.",
      rate: "Demasiados intentos. Espera un minuto.",
      network: "Sin conexión. No se guardó nada; inténtalo de nuevo en unos instantes.",
      server: "No se pudo completar ahora. Inténtalo de nuevo en unos instantes.",
    },
  },
};

const INPUT_PROPS: Partial<Record<ProfileField, React.InputHTMLAttributes<HTMLInputElement>>> = {
  whatsapp: { type: "tel", autoComplete: "tel", placeholder: "(91) 90000-0000" },
  birthDate: { type: "date", autoComplete: "bday", min: "1900-01-01" },
  profession: { autoComplete: "organization-title" },
  heightCm: { inputMode: "decimal", placeholder: "165" },
  weightKg: { inputMode: "decimal", placeholder: "66,5" },
  postalCode: { autoComplete: "postal-code" },
  street: { autoComplete: "address-line1" },
  complement: { autoComplete: "address-line2" },
  district: { autoComplete: "address-level3" },
  cityState: { placeholder: "Belém - PA" },
};

const PERSONAL: Array<[ProfileField, string]> = [
  ["whatsapp", "sm:col-span-3"],
  ["birthDate", "sm:col-span-3"],
  ["heightCm", "sm:col-span-2"],
  ["weightKg", "sm:col-span-2"],
  ["profession", "sm:col-span-2"],
];

const ADDRESS: Array<[ProfileField, string]> = [
  ["postalCode", "sm:col-span-2"],
  ["street", "sm:col-span-4"],
  ["number", "sm:col-span-2"],
  ["complement", "sm:col-span-2"],
  ["district", "sm:col-span-2"],
  ["cityState", "sm:col-span-6"],
];

interface ProfilePanelProps {
  state: PatientProfileState;
  answers: AnamnesisAnswers;
  patientName: string;
  patientEmail: string;
  initials: string;
  /** Modo sem peso, escolhido pela Dra. Letícia. */
  hideWeight: boolean;
  locale: Locale;
}

/** Seção "Meu perfil": foto e dados pessoais do paciente. */
export function ProfilePanel(props: ProfilePanelProps) {
  const { profile, loadFailed, reload } = props.state;
  const ui = COPY[props.locale];

  if (profile) return <ProfileForm {...props} profile={profile} />;
  return (
    <div className="pnl-card p-6 text-sm text-ink-700">
      {loadFailed ? (
        <>
          <p role="alert">{ui.errors.server}</p>
          <button
            type="button"
            onClick={() => void reload()}
            className="mt-4 rounded-full bg-wine-900 px-5 py-2.5 text-xs font-semibold text-cream-50 hover:bg-wine-800"
          >
            {ui.retry}
          </button>
        </>
      ) : (
        <p role="status">{ui.loading}</p>
      )}
    </div>
  );
}

function ProfileForm({
  state,
  profile,
  answers,
  patientName,
  patientEmail,
  initials,
  hideWeight,
  locale,
}: ProfilePanelProps & { profile: PatientProfile }) {
  const ui = COPY[locale];
  const fallback = profileFromAnamnesis(answers);
  const fileRef = useRef<HTMLInputElement>(null);
  const [values, setValues] = useState<PatientProfileFields>(() => pickFields(profile, answers));
  const [invalid, setInvalid] = useState<ProfileField[]>([]);
  const [busy, setBusy] = useState<"form" | "photo" | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const report = (result: ProfileResult, okText: string) => {
    setNotice(
      result.ok ? { ok: true, text: okText } : { ok: false, text: ui.errors[result.code] }
    );
    setInvalid(
      result.ok ? [] : result.code === "whatsapp" ? ["whatsapp"] : (result.fields ?? [])
    );
  };

  const isFromAnamnesis = (key: ProfileField) =>
    (key === "heightCm" || key === "weightKg" || key === "profession") &&
    fallback[key] !== "" &&
    values[key].trim() === fallback[key];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const wrong = invalidProfileFields(values);
    if (wrong.length > 0) {
      report({ ok: false, code: "invalid", fields: wrong }, "");
      document.getElementById(`perfil-${wrong[0]}`)?.focus();
      return;
    }
    setBusy("form");
    // O que continua igual ao questionário não é copiado para o perfil.
    const toSave = { ...values };
    for (const key of PROFILE_FIELDS) if (isFromAnamnesis(key)) toSave[key] = "";
    const result = await state.save(toSave);
    setBusy(null);
    if (result.ok) setValues(pickFields(result.profile, answers));
    report(result, ui.saved);
  };

  const handlePhoto = async (file: File | undefined) => {
    if (!file) return;
    setBusy("photo");
    const result = await state.uploadPhoto(file);
    setBusy(null);
    report(result, ui.photoSaved);
  };

  const handleRemovePhoto = async () => {
    setBusy("photo");
    const result = await state.removePhoto();
    setBusy(null);
    report(result, ui.photoRemoved);
  };

  const renderField = ([key, span]: [ProfileField, string]) => {
    const wrong = invalid.includes(key);
    const id = `perfil-${key}`;
    return (
      <div key={key} className={cn("min-w-0", span)}>
        <div className="flex flex-wrap items-center justify-between gap-x-2">
          <label htmlFor={id} className="text-xs font-semibold text-wine-900">
            {ui.fields[key]}
          </label>
          {isFromAnamnesis(key) && (
            <span className="rounded-full bg-cream-200 px-2 py-0.5 text-[10px] font-semibold text-wine-900">
              {ui.fromAnamnesis}
            </span>
          )}
        </div>
        <input
          id={id}
          type="text"
          maxLength={PROFILE_MAX_LENGTH[key]}
          {...INPUT_PROPS[key]}
          value={values[key]}
          onChange={(e) => {
            setValues((v) => ({ ...v, [key]: e.target.value }));
            setInvalid((list) => list.filter((k) => k !== key));
            setNotice(null);
          }}
          aria-invalid={wrong || undefined}
          aria-describedby={wrong && ui.invalid[key] ? `${id}-erro` : undefined}
          className={cn(
            "mt-1.5 h-11 w-full min-w-0 rounded-2xl border bg-white px-4 text-sm text-ink-900 focus:border-wine-900 focus:outline-none",
            wrong ? "border-red-700" : "border-cream-300"
          )}
        />
        {wrong && ui.invalid[key] && (
          <p id={`${id}-erro`} className="mt-1 text-xs font-medium text-red-800">
            {ui.invalid[key]}
          </p>
        )}
      </div>
    );
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <section className="pnl-card flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:p-7">
        <PersonAvatar
          photoUrl={profile.photoUrl}
          initials={initials}
          className="h-28 w-28 text-4xl ring-4 ring-white"
        />
        <div className="min-w-0">
          <h2 className="text-lg font-semibold break-words text-wine-950">{patientName}</h2>
          <p className="text-xs break-words text-ink-700">{patientEmail}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label={ui.photoTitle}
              tabIndex={-1}
              className="hidden"
              onChange={(e) => {
                void handlePhoto(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-full bg-wine-900 px-5 py-2.5 text-xs font-semibold text-cream-50 hover:bg-wine-800 disabled:opacity-60"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              {busy === "photo" ? ui.saving : profile.photoUrl ? ui.changePhoto : ui.addPhoto}
            </button>
            {profile.photoUrl && (
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => void handleRemovePhoto()}
                className="inline-flex items-center gap-2 rounded-full border border-wine-900/25 bg-white px-5 py-2.5 text-xs font-semibold text-wine-900 hover:bg-cream-100 disabled:opacity-60"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                {ui.removePhoto}
              </button>
            )}
          </div>
          <p className="mt-3 text-xs text-ink-700">
            {ui.photoHint} {ui.privacy}
          </p>
        </div>
      </section>

      <section className="pnl-card p-6 sm:p-7">
        <h2 className="text-base font-semibold text-wine-950">{ui.personalTitle}</h2>
        <p className="mt-1 text-xs text-ink-700">
          {PROFILE_FIELDS.some(isFromAnamnesis) ? `${ui.anamnesisHint} ` : ""}
          {ui.accountHint}
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-6">
          {PERSONAL.filter(([key]) => !(hideWeight && key === "weightKg")).map(renderField)}
        </div>
      </section>

      <section className="pnl-card p-6 sm:p-7">
        <h2 className="text-base font-semibold text-wine-950">{ui.addressTitle}</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-6">{ADDRESS.map(renderField)}</div>
      </section>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={busy !== null}
          className="inline-flex items-center gap-2 rounded-full bg-wine-900 px-7 py-3 text-sm font-semibold text-cream-50 shadow-soft hover:bg-wine-800 disabled:opacity-60"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          {busy === "form" ? ui.saving : ui.save}
        </button>
        <p
          role="status"
          className={cn(
            "text-sm font-semibold",
            notice?.ok ? "text-emerald-900" : "text-red-900"
          )}
        >
          {notice?.text}
        </p>
      </div>
    </form>
  );
}

function pickFields(profile: PatientProfile, answers: AnamnesisAnswers): PatientProfileFields {
  const { photoUrl: _photo, ...fields } = mergeWithAnamnesis(profile, answers);
  return fields;
}
