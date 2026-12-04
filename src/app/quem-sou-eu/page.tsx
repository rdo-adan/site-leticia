import { absoluteUrl } from "@/lib/site-config";
import { QuemSouEuContent } from "@/components/sections/QuemSouEuContent";

export const metadata = {
  alternates: { canonical: absoluteUrl("/quem-sou-eu/") },
  title:
    "Quem Sou Eu | Dra. Letícia Cabeça — Nutricionista e Doutora em Bioquímica",
  description:
    "Conheça a formação acadêmica, trajetória científica na Bioquímica (UEM) e abordagem clínica da Dra. Cynthia Letícia Serra Cabeça (CRN-7 20308).",
};

export default function QuemSouEuPage() {
  return <QuemSouEuContent />;
}
