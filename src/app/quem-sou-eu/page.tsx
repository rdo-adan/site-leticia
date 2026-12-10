import { absoluteUrl } from "@/lib/site-config";
import { QuemSouEuContent } from "@/components/sections/QuemSouEuContent";

export const metadata = {
  alternates: { canonical: absoluteUrl("/quem-sou-eu/") },
  title:
    "Nutricionista Doutora em Bioquímica | Quem é a Dra. Letícia Cabeça",
  description:
    "Conheça a Dra. Cynthia Letícia Serra Cabeça (CRN-7 20308): nutricionista clínica, doutora em Bioquímica pela UEM, com atendimento online baseado em ciência e sem dietas restritivas.",
};

export default function QuemSouEuPage() {
  return <QuemSouEuContent />;
}
