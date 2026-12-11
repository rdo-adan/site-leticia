"use client";

import { useState } from "react";
import { Eye, FileSignature, Printer, RotateCcw } from "lucide-react";
import {
  buildDocTemplate,
  DOC_TYPE_OPTIONS,
  downloadLetterheadDocPdf,
  previewLetterheadDocPdf,
  type LetterheadDocInput,
  type LetterheadDocType,
} from "@/lib/letterhead-documents";
import type { AdminPatientRecord } from "@/lib/portal-store";
import { SITE_CONFIG } from "@/lib/site-config";
import { cn } from "@/lib/utils";

interface AdminDocumentsStudioProps {
  patients: AdminPatientRecord[];
  onFlashError: (msg: string) => void;
}

function todayIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Emissão de documentos no papel timbrado oficial da Dra. Letícia:
 * escolhe o tipo, o paciente, ajusta o texto e baixa o PDF pronto para assinar/enviar.
 */
export function AdminDocumentsStudio({ patients, onFlashError }: AdminDocumentsStudioProps) {
  const [type, setType] = useState<LetterheadDocType>("atestado");
  const [patientId, setPatientId] = useState("");
  const [patientName, setPatientName] = useState("");
  const [patientCpf, setPatientCpf] = useState("");
  const [title, setTitle] = useState("Atestado");
  const [body, setBody] = useState(() => buildDocTemplate("atestado", "", ""));
  const [bodyEdited, setBodyEdited] = useState(false);
  const [city, setCity] = useState("Belém - PA");
  const [issuedAt, setIssuedAt] = useState(todayIso);
  const [signerName, setSignerName] = useState<string>(SITE_CONFIG.brandName);
  const [signerCrn, setSignerCrn] = useState<string>(SITE_CONFIG.crn);
  const [working, setWorking] = useState<"preview" | "download" | null>(null);

  const refreshTemplate = (
    nextType: LetterheadDocType,
    name: string,
    cpf: string,
    force = false
  ) => {
    if (bodyEdited && !force) return;
    setBody(buildDocTemplate(nextType, name, cpf));
    setBodyEdited(false);
  };

  const handleType = (next: LetterheadDocType) => {
    setType(next);
    setTitle(DOC_TYPE_OPTIONS.find((o) => o.value === next)?.title ?? "Documento");
    refreshTemplate(next, patientName, patientCpf, true);
  };

  const handlePatient = (id: string) => {
    setPatientId(id);
    const p = patients.find((x) => x.id === id);
    const name = p?.fullName ?? "";
    setPatientName(name);
    refreshTemplate(type, name, patientCpf);
  };

  const input = (): LetterheadDocInput => ({
    type,
    title,
    patientName,
    patientCpf,
    body,
    city,
    issuedAt,
    signerName,
    signerCrn,
  });

  const run = async (mode: "preview" | "download") => {
    if (!body.trim()) {
      onFlashError("Escreva o texto do documento.");
      return;
    }
    setWorking(mode);
    try {
      if (mode === "preview") await previewLetterheadDocPdf(input());
      else await downloadLetterheadDocPdf(input());
    } catch {
      onFlashError("Não foi possível gerar o PDF.");
    } finally {
      setWorking(null);
    }
  };

  const fieldCls =
    "mt-1 w-full rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs text-ink-900 focus:border-wine-900 focus:outline-none";

  return (
    <div className="rounded-[30px] bg-white p-6 shadow-card sm:p-9">
      <h2 className="inline-flex items-center gap-2 font-display text-3xl font-medium text-wine-900">
        <FileSignature className="h-6 w-6" />
        Documentos timbrados
      </h2>
      <p className="mt-1 max-w-2xl text-xs text-ink-700">
        Atestados, declarações, receituários, pedidos de exame e avisos no papel timbrado
        oficial. O PDF é gerado aqui no navegador e não fica salvo no site.
      </p>

      <div className="mt-6 flex flex-wrap gap-2">
        {DOC_TYPE_OPTIONS.map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => handleType(o.value)}
            aria-pressed={type === o.value}
            className={cn(
              "rounded-full px-4 py-2 font-sans text-[10.5px] font-semibold uppercase",
              type === o.value ? "bg-wine-900 text-cream-50" : "bg-cream-100 text-wine-900 hover:bg-cream-200"
            )}
          >
            {o.label}
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-12">
        <label className="sm:col-span-4">
          <span className="text-[10.5px] font-bold text-wine-900">Paciente cadastrado</span>
          <select value={patientId} onChange={(e) => handlePatient(e.target.value)} className={fieldCls}>
            <option value="">Digitar o nome ao lado</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.fullName}
              </option>
            ))}
          </select>
        </label>
        <label className="sm:col-span-5">
          <span className="text-[10.5px] font-bold text-wine-900">Nome no documento</span>
          <input
            type="text"
            maxLength={160}
            value={patientName}
            onChange={(e) => {
              setPatientName(e.target.value);
              refreshTemplate(type, e.target.value, patientCpf);
            }}
            className={fieldCls}
          />
        </label>
        <label className="sm:col-span-3">
          <span className="text-[10.5px] font-bold text-wine-900">CPF (opcional)</span>
          <input
            type="text"
            inputMode="numeric"
            maxLength={14}
            value={patientCpf}
            onChange={(e) => {
              setPatientCpf(e.target.value);
              refreshTemplate(type, patientName, e.target.value);
            }}
            placeholder="000.000.000-00"
            className={fieldCls}
          />
        </label>
        <label className="sm:col-span-12">
          <span className="text-[10.5px] font-bold text-wine-900">Título</span>
          <input
            type="text"
            maxLength={80}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={fieldCls}
          />
        </label>
        <label className="sm:col-span-12">
          <span className="flex items-center justify-between text-[10.5px] font-bold text-wine-900">
            Texto do documento
            <button
              type="button"
              onClick={() => refreshTemplate(type, patientName, patientCpf, true)}
              className="inline-flex items-center gap-1 font-sans text-[10px] font-semibold text-wine-700 hover:underline"
            >
              <RotateCcw className="h-3 w-3" />
              Voltar ao modelo
            </button>
          </span>
          <textarea
            rows={12}
            maxLength={8000}
            value={body}
            onChange={(e) => {
              setBody(e.target.value);
              setBodyEdited(true);
            }}
            className={cn(fieldCls, "font-mono leading-relaxed")}
          />
          <span className="mt-1 block text-[10.5px] text-ink-500">
            Linhas que começam com &quot;-&quot; ou &quot;1.&quot; viram itens de lista. Troque os
            campos __:__ e [entre colchetes] antes de gerar.
          </span>
        </label>
        <label className="sm:col-span-3">
          <span className="text-[10.5px] font-bold text-wine-900">Cidade</span>
          <input type="text" maxLength={80} value={city} onChange={(e) => setCity(e.target.value)} className={fieldCls} />
        </label>
        <label className="sm:col-span-3">
          <span className="text-[10.5px] font-bold text-wine-900">Data</span>
          <input type="date" value={issuedAt} onChange={(e) => setIssuedAt(e.target.value)} className={fieldCls} />
        </label>
        <label className="sm:col-span-3">
          <span className="text-[10.5px] font-bold text-wine-900">Assinatura</span>
          <input type="text" maxLength={120} value={signerName} onChange={(e) => setSignerName(e.target.value)} className={fieldCls} />
        </label>
        <label className="sm:col-span-3">
          <span className="text-[10.5px] font-bold text-wine-900">Registro</span>
          <input type="text" maxLength={40} value={signerCrn} onChange={(e) => setSignerCrn(e.target.value)} className={fieldCls} />
        </label>
      </div>

      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={() => run("preview")}
          disabled={working !== null}
          className="inline-flex items-center gap-1.5 rounded-full border border-wine-900/25 bg-cream-50 px-5 py-2.5 font-sans text-[11px] font-semibold text-wine-900 uppercase hover:bg-cream-200 disabled:opacity-60"
        >
          <Eye className="h-3.5 w-3.5" />
          {working === "preview" ? "Gerando..." : "Ver PDF"}
        </button>
        <button
          type="button"
          onClick={() => run("download")}
          disabled={working !== null}
          className="inline-flex items-center gap-1.5 rounded-full bg-wine-900 px-5 py-2.5 font-sans text-[11px] font-semibold text-cream-50 uppercase shadow-soft hover:bg-wine-800 disabled:opacity-60"
        >
          <Printer className="h-3.5 w-3.5" />
          {working === "download" ? "Gerando..." : "Baixar PDF timbrado"}
        </button>
      </div>
    </div>
  );
}
