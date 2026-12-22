"use client";

import { useEffect, useState } from "react";
import { PersonAvatar } from "@/components/panel/PersonAvatar";
import {
  formatPhone,
  loadDemoProfile,
  mergeWithAnamnesis,
  type PatientProfile,
} from "@/lib/patient-profile";
import { type AdminPatientRecord } from "@/lib/portal-store";
import { isSupabaseConfigured } from "@/lib/supabase/client";

function loadDemo(patient: AdminPatientRecord): PatientProfile {
  let answers = null;
  try {
    const raw = window.localStorage.getItem(`dra-leticia-demo-anamnesis-${patient.planSlug}`);
    if (raw) answers = JSON.parse(raw).answers;
  } catch {
    // noop
  }
  const saved = loadDemoProfile();
  return mergeWithAnamnesis(
    { ...saved, whatsapp: saved.whatsapp || formatPhone(patient.whatsapp) },
    answers
  );
}

/** Foto e dados pessoais que o paciente preencheu, dentro do cartão dele. */
export function AdminPatientProfile({ patient }: { patient: AdminPatientRecord }) {
  const [profile, setProfile] = useState<PatientProfile | null>(null);
  const [failed, setFailed] = useState(false);
  const { orderId } = patient;

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setProfile(loadDemo(patient));
      return;
    }
    let cancelled = false;
    fetch(`/api/admin/patient-profile?orderId=${encodeURIComponent(orderId)}`, {
      cache: "no-store",
    })
      .then((r) => r.json())
      .then((data: { ok?: boolean; profile?: PatientProfile }) => {
        if (cancelled) return;
        if (data.ok && data.profile) setProfile(data.profile);
        else setFailed(true);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
    // Recarrega só quando muda o pedido, não a cada edição do cartão.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  if (!profile) {
    return (
      <p role="status" className="mt-4 border-t border-cream-200 pt-4 text-xs text-ink-700">
        {failed ? "Não foi possível carregar o perfil agora." : "Carregando perfil..."}
      </p>
    );
  }

  const address = [
    [profile.street, profile.number].filter(Boolean).join(", "),
    profile.complement,
    profile.district,
    profile.cityState,
    profile.postalCode && `CEP ${profile.postalCode}`,
  ]
    .filter(Boolean)
    .join(" · ");

  const items: Array<[string, string]> = [
    ["Telefone / WhatsApp", profile.whatsapp],
    ["Nascimento", profile.birthDate.split("-").reverse().join("/")],
    ["Altura", profile.heightCm && `${profile.heightCm} cm`],
    ["Peso", profile.weightKg && `${profile.weightKg} kg`],
    ["Profissão", profile.profession],
    ["Endereço", address],
  ];

  return (
    <div className="mt-4 flex flex-col gap-4 border-t border-cream-200 pt-4 sm:flex-row">
      <PersonAvatar
        photoUrl={profile.photoUrl}
        initials={patient.fullName.slice(0, 1).toUpperCase()}
        className="h-20 w-20 text-2xl"
      />
      <dl className="grid min-w-0 flex-1 grid-cols-2 gap-x-5 gap-y-3 md:grid-cols-3">
        {items.map(([label, value]) => (
          <div key={label} className={label === "Endereço" ? "col-span-full" : "min-w-0"}>
            <dt className="text-[11px] font-semibold text-ink-700">{label}</dt>
            <dd className="text-[13px] break-words text-ink-900">{value || "Não informado"}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
