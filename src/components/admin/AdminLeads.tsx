"use client";

import { useEffect, useState } from "react";
import { Mail, MessageCircle, RefreshCw } from "lucide-react";

export interface AdminLead {
  id: string;
  full_name: string;
  email: string;
  whatsapp: string | null;
  source: string;
  message: string | null;
  created_at: string;
}

const SEEN_KEY = "dra-leticia-leads-seen-at";

/** Horário do contato mais recente que a Dra. Letícia já viu neste navegador. */
export function readLeadsSeenAt(): number {
  try {
    return Number(window.localStorage.getItem(SEEN_KEY)) || 0;
  } catch {
    return 0;
  }
}

const SOURCE_LABEL: Record<string, string> = {
  contact: "Mensagem do formulário",
  material: "Baixou material gratuito",
  newsletter: "Novidades por e-mail",
};

function sourceLabel(lead: AdminLead): string {
  if (lead.message?.startsWith("Compra de material")) return "Pedido na loja de materiais";
  return SOURCE_LABEL[lead.source] ?? lead.source;
}

function whatsappLink(lead: AdminLead): string | null {
  const digits = lead.whatsapp?.replace(/\D/g, "") ?? "";
  if (digits.length < 10) return null;
  // Número brasileiro sem o 55 na frente (DDD + 8 ou 9 dígitos).
  const phone = digits.length <= 11 ? `55${digits}` : digits;
  const text = `Olá, ${lead.full_name.split(" ")[0]}! Aqui é a Dra. Letícia Cabeça. Vi seu contato pelo site.`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

interface AdminLeadsProps {
  /** null = carregando. */
  leads: AdminLead[] | null;
  failed: boolean;
  onRetry: () => void;
  onSeen: (seenAt: number) => void;
}

export function AdminLeads({ leads, failed, onRetry, onSeen }: AdminLeadsProps) {
  // Guarda o que era novidade ao abrir, para o selo "Novo" não sumir na hora.
  const [seenBefore] = useState(readLeadsSeenAt);

  useEffect(() => {
    if (!leads?.length) return;
    const latest = Math.max(...leads.map((l) => new Date(l.created_at).getTime()));
    try {
      window.localStorage.setItem(SEEN_KEY, String(latest));
    } catch {
      // Sem armazenamento local, o aviso de novos volta na próxima visita.
    }
    onSeen(latest);
  }, [leads, onSeen]);

  if (failed) {
    return (
      <div role="alert" className="pnl-card p-6 text-sm text-ink-700">
        <p>Não foi possível carregar os contatos.</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-2 inline-flex items-center gap-1.5 font-semibold text-wine-900 underline"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Tentar de novo
        </button>
      </div>
    );
  }
  if (!leads) {
    return (
      <p role="status" className="pnl-card p-6 text-sm text-ink-700">
        Carregando contatos...
      </p>
    );
  }
  if (leads.length === 0) {
    return (
      <p className="pnl-card p-6 text-sm text-ink-700">
        Nenhum contato ainda. Quem escreve pelo formulário ou baixa um guia gratuito aparece aqui.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {leads.map((lead) => {
        const whatsapp = whatsappLink(lead);
        return (
          <li
            key={lead.id}
            className="pnl-card flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-semibold text-wine-900">
                  {lead.full_name}
                </h2>
                {new Date(lead.created_at).getTime() > seenBefore && (
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-900 uppercase">
                    Novo
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-ink-700">
                {sourceLabel(lead)} ·{" "}
                {new Date(lead.created_at).toLocaleString("pt-BR", {
                  dateStyle: "short",
                  timeStyle: "short",
                })}
              </p>
              <p className="mt-0.5 text-xs break-words text-ink-700">
                {lead.email}
                {lead.whatsapp && ` · ${lead.whatsapp}`}
              </p>
              {lead.message && (
                <p className="mt-2 text-sm break-words whitespace-pre-line text-ink-900">
                  {lead.message}
                </p>
              )}
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              {whatsapp && (
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  WhatsApp
                </a>
              )}
              <a
                href={`mailto:${lead.email}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-wine-900/20 bg-white px-4 py-2 text-xs font-semibold text-wine-900 hover:bg-cream-100"
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                E-mail
              </a>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
