import { absoluteUrl } from "@/lib/site-config";
import { InscricaoContent } from "@/components/sections/InscricaoContent";
import { getActivePlans } from "@/lib/plans-service";

export const metadata = {
  alternates: { canonical: absoluteUrl("/inscricao/") },
  title: "Inscrição | Dra. Letícia Cabeça",
  description:
    "Formulário de cadastro, escolha do plano nutricional, aplicação de cupom e pagamento via Asaas.",
};

export default async function InscricaoPage() {
  const plans = await getActivePlans();
  return <InscricaoContent plans={plans} />;
}
