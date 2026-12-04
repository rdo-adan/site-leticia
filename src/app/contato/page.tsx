import { absoluteUrl } from "@/lib/site-config";
import { ContatoContent } from "@/components/sections/ContatoContent";

export const metadata = {
  alternates: { canonical: absoluteUrl("/contato/") },
  title: "Contato | Dra. Letícia Cabeça",
  description:
    "Fale diretamente com a Dra. Letícia Cabeça pelo WhatsApp Business, e-mail, Instagram, LinkedIn, ORCID ou Currículo Lattes.",
};

export default function ContatoPage() {
  return <ContatoContent />;
}
