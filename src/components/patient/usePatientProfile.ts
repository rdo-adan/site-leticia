"use client";

import { useCallback, useEffect, useState } from "react";
import {
  loadDemoProfile,
  saveDemoProfile,
  type PatientProfile,
  type PatientProfileFields,
  type ProfileField,
} from "@/lib/patient-profile";

export type ProfileErrorCode =
  | "auth"
  | "invalid"
  | "whatsapp"
  | "photo"
  | "rate"
  | "network"
  | "server";

export type ProfileResult =
  | { ok: true; profile: PatientProfile }
  | { ok: false; code: ProfileErrorCode; fields?: ProfileField[] };

type ApiReply = {
  ok?: boolean;
  code?: ProfileErrorCode;
  fields?: ProfileField[];
  profile?: PatientProfile;
  photoUrl?: string | null;
};

async function call(path: string, init?: RequestInit): Promise<ApiReply> {
  try {
    const res = await fetch(path, { cache: "no-store", ...init });
    return ((await res.json().catch(() => null)) as ApiReply | null) ?? { code: "server" };
  } catch {
    return { code: "network" };
  }
}

const failure = (r: ApiReply): ProfileResult => ({
  ok: false,
  code: r.code ?? "server",
  fields: r.fields,
});

/** Recorta a foto no centro, em quadrado de 512 px. Regravar também tira a localização (GPS). */
async function cropToSquareJpeg(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 512;
    const ctx = canvas.getContext("2d");
    if (!ctx || !side) throw new Error("imagem inválida");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, 512, 512);
    ctx.drawImage(
      img,
      (img.naturalWidth - side) / 2,
      (img.naturalHeight - side) / 2,
      side,
      side,
      0,
      0,
      512,
      512
    );
    return await new Promise((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("canvas"))), "image/jpeg", 0.86)
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/**
 * Perfil do paciente logado. `live` = site real (API); senão, demonstração no
 * navegador. Só carrega quando `enabled`.
 */
export function usePatientProfile(live: boolean, enabled: boolean) {
  const [profile, setProfile] = useState<PatientProfile | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  const reload = useCallback(async () => {
    setLoadFailed(false);
    if (!live) {
      setProfile(loadDemoProfile());
      return;
    }
    const r = await call("/api/patient/profile");
    if (r.ok && r.profile) setProfile(r.profile);
    else setLoadFailed(true);
  }, [live]);

  useEffect(() => {
    if (enabled) void reload();
    else setProfile(null);
  }, [enabled, reload]);

  const commit = (next: PatientProfile): ProfileResult => {
    if (!live) saveDemoProfile(next);
    setProfile(next);
    return { ok: true, profile: next };
  };

  const save = async (fields: PatientProfileFields): Promise<ProfileResult> => {
    if (!profile) return { ok: false, code: "server" };
    if (!live) return commit({ ...profile, ...fields });
    const r = await call("/api/patient/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fields),
    });
    return r.ok && r.profile ? commit(r.profile) : failure(r);
  };

  const uploadPhoto = async (file: File): Promise<ProfileResult> => {
    if (!profile) return { ok: false, code: "server" };
    let blob: Blob;
    try {
      blob = await cropToSquareJpeg(file);
    } catch {
      return { ok: false, code: "photo" };
    }
    if (!live) return commit({ ...profile, photoUrl: await toDataUrl(blob) });
    const body = new FormData();
    body.append("file", new File([blob], "perfil.jpg", { type: "image/jpeg" }));
    const r = await call("/api/patient/profile/photo", { method: "POST", body });
    return r.ok ? commit({ ...profile, photoUrl: r.photoUrl ?? null }) : failure(r);
  };

  const removePhoto = async (): Promise<ProfileResult> => {
    if (!profile) return { ok: false, code: "server" };
    if (live) {
      const r = await call("/api/patient/profile/photo", { method: "DELETE" });
      if (!r.ok) return failure(r);
    }
    return commit({ ...profile, photoUrl: null });
  };

  return { profile, loadFailed, reload, save, uploadPhoto, removePhoto };
}

export type PatientProfileState = ReturnType<typeof usePatientProfile>;
