import { NextResponse, type NextRequest } from "next/server";

/**
 * Middleware global de segurança:
 * 1. Injeta cabeçalhos HTTP de proteção (HSTS, CSP, X-Content-Type-Options, Referrer-Policy, Permissions-Policy).
 *    Observação: só roda em hospedagem com servidor (Vercel/Cloudflare). No GitHub Pages
 *    (export estático) este arquivo é removido no build e nenhum cabeçalho é enviado.
 * 2. Impede indexação (X-Robots-Tag: noindex) em rotas privadas (/admin, /paciente, /api).
 * 3. Bloqueia acesso não autenticado a /admin em produção quando Supabase estiver ativo
 *    (a verificação definitiva de `role = 'admin'` ocorre no servidor/Supabase RLS).
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const response = NextResponse.next();

  // Cabeçalhos de blindagem padrão OWASP
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("X-Frame-Options", "SAMEORIGIN");
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), interest-cohort=()"
  );

  // Content-Security-Policy: limita de onde o navegador aceita carregar scripts,
  // iframes e conexões. 'unsafe-inline' em script-src é necessário enquanto o
  // Next.js não usar nonce; mesmo assim bloqueia scripts de domínios externos,
  // <object>, <base> trocado e envio de formulários para fora do site.
  const supabaseOrigin = (() => {
    try {
      return process.env.NEXT_PUBLIC_SUPABASE_URL
        ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin
        : "";
    } catch {
      return "";
    }
  })();
  const supabaseWs = supabaseOrigin.replace(/^https:/, "wss:");
  // Domínios de agenda configurados (Cal.com próprio ou com domínio personalizado).
  const calOrigins = [
    process.env.NEXT_PUBLIC_CAL_LC30_URL,
    process.env.NEXT_PUBLIC_CAL_LC60_URL,
  ]
    .map((raw) => {
      try {
        return raw && /^https:\/\//.test(raw.trim()) ? new URL(raw.trim()).origin : "";
      } catch {
        return "";
      }
    })
    .filter(Boolean)
    .join(" ");
  const isDev = process.env.NODE_ENV !== "production";
  // Anúncios: libera Google (gtag/Ads) e Meta Pixel só quando configurados.
  const hasGoogle = Boolean(
    process.env.NEXT_PUBLIC_GA4_ID || process.env.NEXT_PUBLIC_GOOGLE_ADS_ID
  );
  const hasMeta = Boolean(process.env.NEXT_PUBLIC_META_PIXEL_ID);
  const adScripts = [
    hasGoogle ? "https://www.googletagmanager.com" : "",
    hasMeta ? "https://connect.facebook.net" : "",
  ].filter(Boolean).join(" ");
  const adConnect = [
    hasGoogle
      ? "https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://*.g.doubleclick.net https://www.google.com https://googleads.g.doubleclick.net"
      : "",
    hasMeta ? "https://www.facebook.com https://connect.facebook.net" : "",
  ].filter(Boolean).join(" ");
  const adFrames = hasGoogle ? "https://td.doubleclick.net https://www.googletagmanager.com" : "";
  const csp = [
    "default-src 'self'",
    // 'wasm-unsafe-eval': libera só WebAssembly (medição da silhueta com MediaPipe).
    `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ""} ${adScripts}`.trim(),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    // storage.googleapis.com: download do modelo de pose do MediaPipe (nenhuma foto é enviada).
    `connect-src 'self' https://storage.googleapis.com ${supabaseOrigin} ${supabaseWs} ${adConnect}`.replace(/\s+/g, " ").trim(),
    `frame-src 'self' https://cal.com https://*.cal.com ${calOrigins} ${adFrames}`.replace(/\s+/g, " ").trim(),
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
  ].join("; ");
  response.headers.set("Content-Security-Policy", csp);

  if (process.env.NODE_ENV === "production") {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=63072000; includeSubDomains; preload"
    );
  }

  // Nunca indexar áreas privadas ou APIs
  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/paciente") ||
    pathname.startsWith("/entrar") ||
    pathname.startsWith("/api")
  ) {
    response.headers.set(
      "X-Robots-Tag",
      "noindex, nofollow, noarchive, nosnippet"
    );
    response.headers.set("Cache-Control", "no-store, max-age=0");
  }

  // Proteção adicional de entrada em /admin quando em produção com Supabase ativo
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  if (pathname.startsWith("/admin") && supabaseConfigured) {
    const hasSupabaseSessionCookie = request.cookies
      .getAll()
      .some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));

    // Sem sessão válida, responde como 404 invisível (não revela nem redireciona
    // confirmando que a rota administrativa existe).
    if (!hasSupabaseSessionCookie) {
      return NextResponse.rewrite(new URL("/not-found", request.url), {
        status: 404,
      });
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|images/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
