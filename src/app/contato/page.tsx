import { BreadcrumbJsonLd } from "@/components/seo/BreadcrumbJsonLd";
import { absoluteUrl } from "@/lib/site-config";
import { ContatoContent } from "@/components/sections/ContatoContent";

export const metadata = {
  alternates: { canonical: absoluteUrl("/contato/") },
  title: "Agende Consulta com Nutricionista Online | Dra. Letícia",
  description:
    "Fale com a nutricionista Dra. Letícia Cabeça pelo WhatsApp, tire dúvidas sobre os planos e agende sua consulta online. Atendimento em todo o Brasil.",
};

export default function ContatoPage() {
  return (
    <>
      <BreadcrumbJsonLd name="Contato" path="/contato/" />
      <ContatoContent />
    </>
  );
}
