import { AdminContent } from "@/components/sections/AdminContent";

export const metadata = {
  title: "Painel Administrativo | Dra. Letícia Cabeça",
  description:
    "Painel restrito da Dra. Letícia Cabeça para gestão de pedidos, anamneses, planos, cupons e materiais.",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminContent />;
}
