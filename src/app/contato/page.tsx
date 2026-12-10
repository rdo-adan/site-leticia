import { absoluteUrl } from "@/lib/site-config";
import { ContatoContent } from "@/components/sections/ContatoContent";

export const metadata = {
  alternates: { canonical: absoluteUrl("/contato/") },
  title: "Agende sua Consulta com Nutricionista Online | Contato Dra. Letícia Cabeça",
  description:
    "Fale com a nutricionista Dra. Letícia Cabeça pelo WhatsApp, tire dúvidas sobre os planos e agende sua consulta online. Atendimento para todo o Brasil e exterior.",
};

export default function ContatoPage() {
  return <ContatoContent />;
}
