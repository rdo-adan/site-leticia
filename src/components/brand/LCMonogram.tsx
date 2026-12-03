import type { SVGProps } from "react";

interface LCMonogramProps extends SVGProps<SVGSVGElement> {
  tone?: "wine" | "cream" | "gold";
}

const TONE_COLORS = {
  wine: "#5A051D",
  cream: "#F2E5D3",
  gold: "#8A5E4B",
} as const;

/**
 * Monograma caligráfico "LC" com ramo de duas folhas,
 * fiel à identidade visual do PDF da Dra. Letícia Cabeça.
 */
export function LCMonogram({
  tone = "wine",
  className,
  ...props
}: LCMonogramProps) {
  const stroke = TONE_COLORS[tone];

  return (
    <svg
      viewBox="0 0 220 130"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Monograma Dra. Letícia Cabeça"
      className={className}
      {...props}
    >
      {/* Letra L caligráfica */}
      <path
        d="M54 34C64 14 82 10 86 22C90 34 72 60 54 84C36 106 16 104 12 94C8 84 22 76 46 82C74 88 106 104 134 94"
        stroke={stroke}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Letra C entrelaçada */}
      <path
        d="M158 38C152 20 128 16 108 32C88 48 80 78 96 98C112 118 148 110 174 84C182 76 190 66 196 58"
        stroke={stroke}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Folha superior direita */}
      <path
        d="M174 62C176 45 186 33 198 30C196 44 188 56 174 62Z"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M175 61C182 51 189 42 195 34"
        stroke={stroke}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* Folha inferior direita */}
      <path
        d="M180 66C191 56 203 52 212 54C206 66 194 72 180 66Z"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M182 65C192 62 201 59 209 55"
        stroke={stroke}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
