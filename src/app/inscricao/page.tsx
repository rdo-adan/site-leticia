import { BreadcrumbJsonLd } from "@/components/seo/BreadcrumbJsonLd";
import { absoluteUrl } from "@/lib/site-config";
import { InscricaoContent } from "@/components/sections/InscricaoContent";
import { getActivePlans } from "@/lib/plans-service";

export const metadata = {
  alternates: { canonical: absoluteUrl("/inscricao/") },
  title: "Planos de Nutricionista Online a partir de R$ 100 | Inscrição",
  description:
    "Escolha seu plano com a Dra. Letícia Cabeça: Start Nutri (R$ 100), LC30 ou LC60 com consultas online e suporte no WhatsApp. Pagamento seguro por Pix ou cartão.",
};

export default async function InscricaoPage() {
  const plans = await getActivePlans();
  return (
    <>
      <BreadcrumbJsonLd name="Planos e inscrição" path="/inscricao/" />
      <InscricaoContent plans={plans} />
    </>
  );
}
