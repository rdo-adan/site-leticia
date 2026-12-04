import { absoluteUrl } from "@/lib/site-config";
import { PacienteContent } from "@/components/sections/PacienteContent";

export const metadata = {
  alternates: { canonical: absoluteUrl("/paciente/") },
  robots: { index: false, follow: false },
  title: "Área do Paciente | Dra. Letícia Cabeça",
  description:
    "Acompanhe o status do seu plano alimentar, preencha seu questionário de saúde, agende sua consulta e baixe materiais exclusivos.",
};

export default function PacientePage() {
  return <PacienteContent />;
}
