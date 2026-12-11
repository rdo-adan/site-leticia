import { BreadcrumbJsonLd } from "@/components/seo/BreadcrumbJsonLd";
import { absoluteUrl } from "@/lib/site-config";
import { MateriaisContent } from "@/components/sections/MateriaisContent";

export const metadata = {
  alternates: { canonical: absoluteUrl("/materiais/") },
  title: "Guias Gratuitos de Alimentação Saudável | Dra. Letícia",
  description:
    "Baixe guias práticos gratuitos de nutrição e alimentação saudável preparados por nutricionista doutora em Bioquímica, mais materiais exclusivos para pacientes.",
};

export default function MateriaisPage() {
  return (
    <>
      <BreadcrumbJsonLd name="Materiais" path="/materiais/" />
      <MateriaisContent />
    </>
  );
}
