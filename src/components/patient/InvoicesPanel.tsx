"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  MessageCircle,
  ShieldCheck,
  Upload,
} from "lucide-react";
import {
  downloadPaymentReceiptPdf,
  type InvoiceRecord,
} from "@/lib/diet-pdf";
import {
  loadDemoInvoices,
  PORTAL_SYNC_CHANNEL,
  saveDemoInvoices,
} from "@/lib/portal-store";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { buildWhatsAppUrl, cn, formatBRL } from "@/lib/utils";

interface InvoicesPanelProps {
  orderId: string;
  planName: string;
  amountCents: number;
  patientName: string;
  patientEmail: string;
  onBack: () => void;
}

const MONTHS_PT = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

export function InvoicesPanel({
  orderId,
  planName,
  amountCents,
  patientName,
  patientEmail,
  onBack,
}: InvoicesPanelProps) {
  // No site real, começa vazio: nunca mostra faturas de demonstração ao paciente.
  const [invoices, setInvoices] = useState<InvoiceRecord[]>(() =>
    isSupabaseConfigured() ? [] : loadDemoInvoices(orderId, planName, amountCents)
  );
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // Sincronização em tempo real (Supabase Realtime em produção OU BroadcastChannel no Demo)
  useEffect(() => {
    if (isSupabaseConfigured()) {
      const fetchLive = async () => {
        const res = await fetch("/api/patient/invoices").catch(() => null);
        if (!res?.ok) return;
        const data = (await res.json()) as {
          ok?: boolean;
          invoices?: InvoiceRecord[];
        };
        if (data.ok && Array.isArray(data.invoices)) {
          setInvoices(data.invoices);
        }
      };

      fetchLive();

      const supabase = createClient();
      if (!supabase) return;
      const rtChannel = supabase
        .channel(`patient-invoices-${orderId}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "invoices" },
          () => {
            fetchLive();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(rtChannel);
      };
    }

    const refresh = () => {
      setInvoices(loadDemoInvoices(orderId, planName, amountCents));
    };

    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel(PORTAL_SYNC_CHANNEL);
      channel.onmessage = (ev) => {
        if (ev.data?.topic === "invoices") refresh();
      };
    } catch {
      // noop
    }

    window.addEventListener("storage", refresh);
    return () => {
      channel?.close();
      window.removeEventListener("storage", refresh);
    };
  }, [orderId, planName, amountCents]);

  // Agrupa faturas temporalmente por Ano -> Mês (mais recentes primeiro)
  const groupedByYear = useMemo(() => {
    const map = new Map<number, InvoiceRecord[]>();
    const sorted = [...invoices].sort((a, b) => {
      if (a.referenceYear !== b.referenceYear) {
        return b.referenceYear - a.referenceYear;
      }
      return b.referenceMonth - a.referenceMonth;
    });
    for (const inv of sorted) {
      const list = map.get(inv.referenceYear) ?? [];
      list.push(inv);
      map.set(inv.referenceYear, list);
    }
    return Array.from(map.entries());
  }, [invoices]);

  const handleUploadReceipt = async (invoiceId: string, file: File | null) => {
    if (!file) return;

    if (isSupabaseConfigured()) {
      const fd = new FormData();
      fd.append("invoiceId", invoiceId);
      fd.append("file", file);
      const res = await fetch("/api/patient/invoices", {
        method: "POST",
        body: fd,
      }).catch(() => null);
      if (res?.ok) {
        const data = (await res.json()) as {
          receiptFileName?: string;
          receiptUploadedAt?: string;
        };
        setInvoices((prev) =>
          prev.map((inv) =>
            inv.id === invoiceId
              ? {
                  ...inv,
                  gatewayStatus: "receipt_submitted",
                  receiptFileName: data.receiptFileName ?? file.name,
                  receiptUploadedAt:
                    data.receiptUploadedAt ?? new Date().toISOString(),
                }
              : inv
          )
        );
        return;
      }
    }

    const reader = new FileReader();
    reader.onload = () => {
      const next = invoices.map((inv) =>
        inv.id === invoiceId
          ? {
              ...inv,
              gatewayStatus: "receipt_submitted" as const,
              receiptFileName: file.name,
              receiptDataUrl: String(reader.result),
              receiptUploadedAt: new Date().toISOString(),
            }
          : inv
      );
      setInvoices(next);
      saveDemoInvoices(next);
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadReceipt = async (invoice: InvoiceRecord) => {
    setDownloadingId(invoice.id);
    try {
      await downloadPaymentReceiptPdf({
        patientName,
        patientEmail,
        invoice,
      });
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="rounded-[30px] bg-white p-6 shadow-card sm:p-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold tracking-[0.12em] text-wine-900 uppercase hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Voltar ao Painel do Paciente
      </button>

      <div className="mt-5">
        <p className="font-sans text-[10.5px] font-bold tracking-[0.16em] text-wine-700 uppercase">
          Financeiro & Comprovantes · Verificação em 2 Etapas
        </p>
        <h2 className="mt-1 font-display text-3xl font-medium text-wine-900 sm:text-4xl">
          Minhas Faturas por Ano e Mês
        </h2>
        <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-ink-700 sm:text-sm">
          Acompanhe suas faturas organizadas cronologicamente. Para total
          segurança, cada pagamento passa por <strong>2 etapas</strong>: (1)
          pagamento via Asaas / envio do comprovante aqui na plataforma e (2)
          conferência e <strong>OK</strong> final da Dra. Letícia.
        </p>
      </div>

      {/* Explicação visual das 2 etapas */}
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-red-200 bg-red-50/70 p-3.5 text-xs">
          <span className="inline-flex items-center gap-1 font-sans text-[10px] font-bold text-red-800 uppercase">
            <AlertCircle className="h-3.5 w-3.5" />
            Pendente
          </span>
          <p className="mt-1 text-red-950/85">
            Fatura aberta — pague pelo link Asaas e anexe seu comprovante.
          </p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs">
          <span className="inline-flex items-center gap-1 font-sans text-[10px] font-bold text-amber-800 uppercase">
            <Clock className="h-3.5 w-3.5" />
            Em verificação (1/2)
          </span>
          <p className="mt-1 text-amber-950/85">
            Comprovante salvo! A Dra. Letícia foi notificada para conferir o
            recebimento.
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs">
          <span className="inline-flex items-center gap-1 font-sans text-[10px] font-bold text-emerald-800 uppercase">
            <CheckCircle2 className="h-3.5 w-3.5" />
            OK — Confirmado (2/2)
          </span>
          <p className="mt-1 text-emerald-950/85">
            Valor conferido pela Dra. Letícia! Comprovante oficial liberado em
            PDF.
          </p>
        </div>
      </div>

      {/* Lista de Faturas agrupada por Ano -> Mês */}
      <div className="mt-7 space-y-6">
        {groupedByYear.length === 0 && (
          <p className="rounded-2xl border border-cream-200 bg-cream-50 px-5 py-6 text-center text-sm text-ink-700">
            Nenhuma fatura por aqui ainda. Quando houver uma cobrança do seu plano,
            ela aparece nesta lista.
          </p>
        )}
        {groupedByYear.map(([year, list]) => (
          <div key={year}>
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-wine-900 px-4 py-1 font-display text-xl font-semibold text-cream-50">
                {year}
              </span>
              <div className="h-px flex-1 bg-cream-200" />
            </div>

            <div className="mt-4 space-y-3">
              {list.map((inv) => {
                const monthName =
                  MONTHS_PT[inv.referenceMonth - 1] ??
                  String(inv.referenceMonth);
                const isOk = inv.nutritionistVerified;
                const isVerifying =
                  !isOk &&
                  (inv.gatewayStatus === "paid_gateway" ||
                    inv.gatewayStatus === "receipt_submitted");

                const whatsappReceiptUrl = buildWhatsAppUrl(
                  `Olá, Dra. Letícia! Segue a confirmação da minha fatura de ${monthName}/${inv.referenceYear} — Plano ${inv.planName} (${formatBRL(inv.amountCents)}, Fatura #${inv.id}).\nStatus na plataforma: ${
                    isOk
                      ? "OK Confirmado"
                      : "Comprovante enviado na Área do Paciente aguardando seu OK"
                  }.`
                );

                return (
                  <div
                    key={inv.id}
                    className={cn(
                      "rounded-[24px] border p-5 transition",
                      isOk
                        ? "border-emerald-200 bg-emerald-50/40"
                        : isVerifying
                          ? "border-amber-200 bg-amber-50/40"
                          : "border-red-200 bg-white"
                    )}
                  >
                    <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-2xl font-semibold text-wine-900">
                            {monthName} {inv.referenceYear}
                          </h3>
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-3 py-0.5 font-sans text-[10px] font-bold uppercase",
                              isOk
                                ? "bg-emerald-700 text-white"
                                : isVerifying
                                  ? "bg-amber-700 text-white"
                                  : "bg-red-600 text-white"
                            )}
                          >
                            {isOk ? (
                              <>
                                <CheckCircle2 className="h-3 w-3" />
                                OK · Pago
                              </>
                            ) : isVerifying ? (
                              <>
                                <Clock className="h-3 w-3" />
                                Aguardando OK da Dra. Letícia
                              </>
                            ) : (
                              <>
                                <AlertCircle className="h-3 w-3" />
                                Pendente
                              </>
                            )}
                          </span>
                        </div>

                        <p className="mt-1 text-xs text-ink-700">
                          <strong>{inv.planName}</strong> ·{" "}
                          <strong>{formatBRL(inv.amountCents)}</strong> ·
                          Vencimento:{" "}
                          {new Date(`${inv.dueDate}T12:00:00`).toLocaleDateString(
                            "pt-BR"
                          )}
                        </p>

                        {inv.receiptFileName && (
                          <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-900">
                            <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                            Comprovante armazenado: {inv.receiptFileName}
                          </p>
                        )}
                      </div>

                      {/* Ações da Fatura */}
                      <div className="flex flex-wrap items-center gap-2">
                        {!isOk && inv.asaasInvoiceUrl && (
                          <a
                            href={inv.asaasInvoiceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full bg-wine-900 px-4 py-2 font-sans text-[10px] font-semibold tracking-[0.08em] text-cream-50 uppercase hover:bg-wine-800"
                          >
                            <CreditCard className="h-3.5 w-3.5" />
                            Pagar via Asaas
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}

                        {!isOk && (
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-wine-900/25 bg-white px-4 py-2 font-sans text-[10px] font-semibold text-wine-900 uppercase hover:bg-cream-100">
                            <Upload className="h-3.5 w-3.5" />
                            {inv.receiptFileName
                              ? "Trocar comprovante"
                              : "Anexar comprovante"}
                            <input
                              type="file"
                              accept="application/pdf,image/jpeg,image/png,image/webp"
                              className="hidden"
                              onChange={(e) =>
                                handleUploadReceipt(
                                  inv.id,
                                  e.target.files?.[0] ?? null
                                )
                              }
                            />
                          </label>
                        )}

                        {(isOk || isVerifying) && (
                          <button
                            type="button"
                            onClick={() => handleDownloadReceipt(inv)}
                            disabled={downloadingId === inv.id}
                            className="inline-flex items-center gap-1.5 rounded-full border border-wine-900/20 bg-white px-4 py-2 font-sans text-[10px] font-semibold text-wine-900 uppercase hover:bg-cream-100 disabled:opacity-50"
                          >
                            <Download className="h-3.5 w-3.5" />
                            {downloadingId === inv.id
                              ? "..."
                              : "Comprovante PDF"}
                          </button>
                        )}

                        {(isOk || isVerifying) && (
                          <a
                            href={whatsappReceiptUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-2 font-sans text-[10px] font-semibold text-white uppercase hover:bg-emerald-800"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            Enviar no WhatsApp
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
