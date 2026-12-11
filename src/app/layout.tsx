import type { Metadata, Viewport } from "next";
import { Alice, Cormorant_Garamond, Lora, Montserrat } from "next/font/google";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HelpChatbot } from "@/components/ui/HelpChatbot";
import { SmoothScroll } from "@/components/ui/SmoothScroll";
import { SpotlightTracker } from "@/components/ui/SpotlightTracker";
import { LanguageProvider } from "@/lib/i18n/context";
import { absoluteUrl, SITE_CONFIG, SITE_URL } from "@/lib/site-config";
import "./globals.css";

const TITLE = "Dra. Letícia Cabeça | Nutricionista — Doutora em Bioquímica";
const DESCRIPTION =
  "Consultoria nutricional e acompanhamento clínico online individualizado: Start Nutri, LC30 e LC60. Ciência, investigação clínica e plano prático no app DietSystem.";

export const metadata: Metadata = {
  metadataBase: new URL(`${SITE_URL}/`),
  alternates: { canonical: absoluteUrl("/") },
  title: {
    default: TITLE,
    template: "%s",
  },
  description: DESCRIPTION,
  applicationName: SITE_CONFIG.brandName,
  authors: [{ name: SITE_CONFIG.fullName }],
  keywords: [
    "nutricionista online",
    "consultoria nutricional",
    "Letícia Cabeça",
    "nutricionista Belém",
    "doutora em bioquímica",
    "emagrecimento",
    "plano alimentar",
  ],
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: absoluteUrl("/"),
    siteName: SITE_CONFIG.brandName,
    title: TITLE,
    description: DESCRIPTION,
    images: [
      {
        url: absoluteUrl("/images/studio/hero-leticia.webp"),
        width: 1200,
        height: 1800,
        alt: "Dra. Letícia Cabeça, nutricionista",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: [absoluteUrl("/images/studio/hero-leticia.webp")],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#5A051D",
  width: "device-width",
  initialScale: 1,
};

// Fontes servidas pelo próprio site (next/font): sem requisição extra ao Google,
// sem texto "pulando" quando a fonte carrega e só os estilos realmente usados.
const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-cormorant",
});
const serif = Lora({
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-lora",
});
const editorial = Alice({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  variable: "--font-alice",
});
const sans = Montserrat({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-montserrat",
});

// Dados estruturados (JSON-LD): ajudam o Google e buscadores de IA a entender
// quem é a profissional, o registro no CRN e os perfis oficiais.
const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": `${absoluteUrl("/")}#leticia`,
      name: SITE_CONFIG.fullName,
      alternateName: SITE_CONFIG.brandName,
      jobTitle: "Nutricionista — Doutora em Bioquímica",
      image: absoluteUrl("/images/studio/hero-leticia.webp"),
      url: absoluteUrl("/quem-sou-eu/"),
      email: `mailto:${SITE_CONFIG.email}`,
      identifier: {
        "@type": "PropertyValue",
        propertyID: "CRN-7",
        value: SITE_CONFIG.crn.replace("CRN-7 ", ""),
      },
      sameAs: [
        SITE_CONFIG.instagramUrl,
        SITE_CONFIG.linkedinUrl,
        SITE_CONFIG.orcidUrl,
        SITE_CONFIG.lattesUrl,
      ],
    },
    {
      "@type": ["ProfessionalService", "MedicalBusiness"],
      "@id": `${absoluteUrl("/")}#consultorio`,
      name: SITE_CONFIG.brandName,
      description: DESCRIPTION,
      url: absoluteUrl("/"),
      image: absoluteUrl("/images/studio/hero-leticia.webp"),
      telephone: `+${SITE_CONFIG.whatsappNumber}`,
      email: SITE_CONFIG.email,
      medicalSpecialty: "DietNutrition",
      areaServed: { "@type": "Country", name: "Brasil" },
      availableLanguage: ["pt-BR", "en", "es"],
      founder: { "@id": `${absoluteUrl("/")}#leticia` },
    },
    {
      "@type": "WebSite",
      "@id": `${absoluteUrl("/")}#site`,
      url: absoluteUrl("/"),
      name: SITE_CONFIG.brandName,
      inLanguage: "pt-BR",
      publisher: { "@id": `${absoluteUrl("/")}#consultorio` },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${display.variable} ${serif.variable} ${editorial.variable} ${sans.variable}`}
    >
      <body className="flex min-h-screen flex-col overflow-x-hidden">
        <a href="#conteudo" className="skip-link">
          Pular para o conteúdo
        </a>
        <script
          type="application/ld+json"
          // Conteúdo fixo, gerado no próprio servidor a partir do site-config.
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(STRUCTURED_DATA).replace(/</g, "\\u003c"),
          }}
        />
        <LanguageProvider>
          <Navbar />
          <main id="conteudo" tabIndex={-1} className="flex-1 focus:outline-none">
            {children}
          </main>
          <Footer />
          <HelpChatbot />
          <SmoothScroll />
          <SpotlightTracker />
        </LanguageProvider>
      </body>
    </html>
  );
}
