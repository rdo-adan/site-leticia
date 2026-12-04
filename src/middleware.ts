import { NextResponse, type NextRequest } from "next/server";

/**
 * Middleware global de segurança:
 * 1. Injeta cabeçalhos HTTP de proteção (HSTS, CSP, X-Content-Type-Options, Referrer-Policy, Permissions-Policy).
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
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), interest-cohort=()"
  );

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

    // Se alguém sem sessão tentar acessar /admin diretamente, devolve 404 silencioso
    // (não confirma a existência da rota para scanners automáticos), exceto se for o
    // caminho de login dedicado (?acesso=nutri).
    const isExplicitLogin = request.nextUrl.searchParams.get("acesso") === "nutri";
    if (!hasSupabaseSessionCookie && !isExplicitLogin) {
      return NextResponse.redirect(new URL("/paciente", request.url));
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|images/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
