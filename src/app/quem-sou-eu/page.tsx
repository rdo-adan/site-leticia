import { BreadcrumbJsonLd } from "@/components/seo/BreadcrumbJsonLd";
import { absoluteUrl } from "@/lib/site-config";
import { QuemSouEuContent } from "@/components/sections/QuemSouEuContent";

export const metadata = {
  alternates: { canonical: absoluteUrl("/quem-sou-eu/") },
  title:
    "Nutricionista Doutora em Bioquímica | Dra. Letícia Cabeça",
  description:
    "Conheça a Dra. Letícia Cabeça (CRN-7 20308): nutricionista clínica e doutora em Bioquímica pela UEM, com atendimento online baseado em ciência.",
};

export default function QuemSouEuPage() {
  return (
    <>
      <BreadcrumbJsonLd name="Quem sou eu" path="/quem-sou-eu/" />
      <QuemSouEuContent />
    </>
  );
}
