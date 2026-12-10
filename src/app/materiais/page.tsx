import { absoluteUrl } from "@/lib/site-config";
import { MateriaisContent } from "@/components/sections/MateriaisContent";

export const metadata = {
  alternates: { canonical: absoluteUrl("/materiais/") },
  title: "Guias Gratuitos de Alimentação Saudável | Materiais Dra. Letícia Cabeça",
  description:
    "Baixe guias práticos gratuitos de nutrição e alimentação saudável preparados por nutricionista doutora em Bioquímica, mais materiais exclusivos para pacientes.",
};

export default function MateriaisPage() {
  return <MateriaisContent />;
}
