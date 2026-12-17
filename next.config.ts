import type { NextConfig } from "next";

const isGithubPages = process.env.GITHUB_PAGES === "true";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  devIndicators: false,
  // Não anuncia a tecnologia do site no cabeçalho X-Powered-By.
  poweredByHeader: false,
  ...(isGithubPages
    ? {
        output: "export",
        trailingSlash: true,
        basePath: basePath || undefined,
      }
    : {}),
  images: {
    // Fotos pré-otimizadas em WebP leve (51–148 KB); funciona tanto no GitHub Pages quanto na Cloudflare.
    unoptimized: true,
  },
};

export default nextConfig;

// Em `npm run dev`, disponibiliza os bindings da Cloudflare (ignorado no build).
if (process.env.NODE_ENV === "development" && process.env.GITHUB_PAGES !== "true") {
  import("@opennextjs/cloudflare").then((m) => m.initOpenNextCloudflareForDev()).catch(() => {});
}
