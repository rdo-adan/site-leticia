"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FaqItem {
  question: string;
  answer: string;
}

/**
 * Perguntas em vidro claro: a pergunta e a resposta ficam no mesmo cartão,
 * que ganha borda e sombra ao abrir. O "+" gira e vira "×".
 */
export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        const panelId = `faq-${idx}`;
        return (
          <div
            key={item.question}
            className={cn(
              "fx-glass overflow-hidden rounded-[22px] transition-shadow duration-300",
              isOpen ? "shadow-soft ring-1 ring-wine-900/15" : "ring-1 ring-transparent"
            )}
          >
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              aria-expanded={isOpen}
              aria-controls={panelId}
              className="group flex w-full items-center justify-between gap-4 px-6 py-4.5 text-left font-sans text-sm font-medium text-wine-900 sm:px-7 sm:text-[15px]"
            >
              <span>{item.question}</span>
              <span
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  isOpen
                    ? "rotate-45 bg-wine-900 text-cream-50"
                    : "bg-cream-200 text-wine-900 group-hover:bg-wine-900 group-hover:text-cream-50"
                )}
                aria-hidden="true"
              >
                <Plus className="h-4 w-4" />
              </span>
            </button>

            <div
              id={panelId}
              className={cn("fx-collapse", isOpen && "is-open")}
              inert={!isOpen}
            >
              <div className="overflow-hidden">
                <p className="px-6 pb-6 text-sm leading-relaxed text-ink-700 sm:px-7">
                  {item.answer}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
