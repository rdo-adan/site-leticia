import { absoluteUrl } from "@/lib/site-config";
import { MateriaisContent } from "@/components/sections/MateriaisContent";

export const metadata = {
  alternates: { canonical: absoluteUrl("/materiais/") },
  title: "Materiais e Guias | Dra. Letícia Cabeça",
  description:
    "Biblioteca de guias práticos gratuitos e materiais exclusivos para pacientes dos planos Start Nutri, LC30 e LC60.",
};

export default function MateriaisPage() {
  return <MateriaisContent />;
}
