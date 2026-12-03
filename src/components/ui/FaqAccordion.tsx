"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FaqItem {
  question: string;
  answer: string;
}

export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div className="space-y-3.5">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={item.question} className="overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className={cn(
                "flex w-full items-center justify-between gap-4 rounded-full bg-wine-900 px-6 py-4 text-left font-sans text-sm font-medium text-cream-50 shadow-soft transition-all duration-200 hover:bg-wine-800 sm:px-8 sm:py-4.5 sm:text-[15px]",
                isOpen && "bg-wine-800"
              )}
            >
              <span>{item.question}</span>
              <ChevronDown
                className={cn(
                  "h-4.5 w-4.5 shrink-0 text-cream-200 transition-transform duration-300",
                  isOpen && "rotate-180"
                )}
              />
            </button>

            <div
              className={cn("fx-collapse", isOpen && "is-open")}
              inert={!isOpen}
            >
              <div className="overflow-hidden">
                  <div className="mx-3 mt-1.5 rounded-[22px] border border-wine-900/10 bg-white/90 px-6 py-5 text-sm leading-relaxed text-ink-700 shadow-xs sm:mx-5">
                    {item.answer}
                  </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
