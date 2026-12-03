export const SITE_CONFIG = {
  brandName: "Dra. Letícia Cabeça",
  fullName: "Cynthia Letícia Serra Cabeça",
  crn: "CRN-7 20308",
  /** Aplicativo atual de entrega dos planos (pronto para migrar para "Nutrilha" no futuro) */
  deliveryAppName: "DietSystem",
  nutrilha: {
    name: "Nutrilha",
    sloganPt: "Cada refeição, um passo.",
    sloganEn: "Every meal, a step forward.",
  },
  whatsappNumber:
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/\D/g, "") ||
    "559181124178",
  whatsappDisplay: "+55 (91) 8112-4178",
  email: "draleticiacabeca@gmail.com",
  instagramHandle: "@leticiacabecaa",
  instagramUrl:
    process.env.NEXT_PUBLIC_INSTAGRAM_URL ||
    "https://www.instagram.com/leticiacabecaa/",
  linkedinUrl: "https://www.linkedin.com/in/leticia-cabeca/",
  orcidId: "0000-0002-9303-8643",
  orcidUrl: "https://orcid.org/0000-0002-9303-8643",
  lattesUrl: "http://lattes.cnpq.br/6167587016731433",
} as const;

/**
 * URL pública completa do site (inclui o basePath no GitHub Pages).
 * Usada para SEO, sitemap e prévia de links no WhatsApp/Instagram.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
).replace(/\/$/, "");

export function absoluteUrl(path = "/"): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
