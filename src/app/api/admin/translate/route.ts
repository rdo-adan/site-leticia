import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApiContext } from "@/lib/admin-auth-server";
import { isDemoModeEnabled } from "@/lib/demo-auth";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { type NewsPostLocaleOverride } from "@/lib/studio-store";

const translateSchema = z.object({
  title: z.string().max(300).optional().default(""),
  subtitle: z.string().max(600).optional().default(""),
  body: z.string().max(4000).optional().default(""),
  bullets: z.array(z.string().max(300)).max(12).optional().default([]),
  badgeText: z.string().max(100).optional().default(""),
  ctaLabel: z.string().max(100).optional().default(""),
});

type TranslateInput = z.infer<typeof translateSchema>;

async function translateViaGtx(text: string, targetLang: "en" | "es"): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) return "";

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=pt&tl=${targetLang}&dt=t&q=${encodeURIComponent(trimmed)}`;
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" },
      cache: "no-store",
    });
    if (res.ok) {
      const data = (await res.json()) as unknown[];
      if (Array.isArray(data) && Array.isArray(data[0])) {
        const joined = (data[0] as Array<unknown[]>)
          .map((seg) => (Array.isArray(seg) && typeof seg[0] === "string" ? seg[0] : ""))
          .join("");
        if (joined.trim()) return joined.trim();
      }
    }
  } catch {
    // tenta fallback MyMemory abaixo
  }

  try {
    const mmUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(trimmed.slice(0, 480))}&langpair=pt|${targetLang}`;
    const res = await fetch(mmUrl, { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as {
        responseData?: { translatedText?: string };
      };
      const out = data.responseData?.translatedText?.trim();
      if (out && !out.toUpperCase().includes("MYMEMORY WARNING")) {
        return out;
      }
    }
  } catch {
    // fallback texto original
  }

  return trimmed;
}

async function translateAllViaGemini(
  input: TranslateInput
): Promise<Record<"en-US" | "es-ES", NewsPostLocaleOverride> | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const model = process.env.GEMINI_VISION_MODEL?.trim() || "gemini-2.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const prompt = `Traduza o conteúdo editorial abaixo (escrito em português do Brasil para o site da nutricionista clínica Dra. Letícia Cabeça, Doutora em Bioquímica) para Inglês americano ("en-US") e Espanhol da Espanha ("es-ES").
Mantenha tom acolhedor, científico e editorial elegante. Preserve nomes próprios como "Dra. Letícia Cabeça", "Start Nutri", "LC30", "LC60", "DietSystem" e "CRN-7 20308".

Entrada JSON:
${JSON.stringify(input)}

Retorne APENAS um JSON válido com esta estrutura exata:
{
  "en-US": { "title": "", "subtitle": "", "body": "", "bullets": [], "badgeText": "", "ctaLabel": "" },
  "es-ES": { "title": "", "subtitle": "", "body": "", "bullets": [], "badgeText": "", "ctaLabel": "" }
}`;

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json",
        },
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<
      Record<"en-US" | "es-ES", NewsPostLocaleOverride>
    >;
    if (parsed["en-US"] && parsed["es-ES"]) {
      return {
        "en-US": parsed["en-US"],
        "es-ES": parsed["es-ES"],
      };
    }
  } catch {
    // cai no fallback GTX/MyMemory
  }

  return null;
}

async function translateStructViaGtx(
  input: TranslateInput,
  lang: "en" | "es"
): Promise<NewsPostLocaleOverride> {
  const [title, subtitle, body, badgeText, ctaLabel, ...bullets] =
    await Promise.all([
      translateViaGtx(input.title, lang),
      translateViaGtx(input.subtitle, lang),
      translateViaGtx(input.body, lang),
      translateViaGtx(input.badgeText, lang),
      translateViaGtx(input.ctaLabel, lang),
      ...input.bullets.map((b) => translateViaGtx(b, lang)),
    ]);

  return {
    title,
    subtitle,
    body,
    badgeText,
    ctaLabel,
    bullets: bullets.filter((b) => b.length > 0),
  };
}

/**
 * POST /api/admin/translate
 * Traduz automaticamente notícias e avisos da Dra. Letícia (PT-BR -> EN-US & ES-ES).
 * Protegido por sessão admin + rate limiting.
 */
export async function POST(request: Request) {
  const rl = checkRateLimit("admin-translate", getClientIp(request), 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Muitas traduções em sequência. Aguarde instantes." },
      { status: 429 }
    );
  }

  const ctx = await requireAdminApiContext();
  if (ctx.status !== "ok" && !(ctx.status === "preview" && isDemoModeEnabled())) {
    return NextResponse.json(
      { ok: false, error: "Acesso restrito à administração." },
      { status: 403 }
    );
  }

  const parsed = translateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Payload de tradução inválido." },
      { status: 400 }
    );
  }

  const input = parsed.data;

  // 1. Tenta Gemini (se configurado no .env.local)
  const viaGemini = await translateAllViaGemini(input);
  if (viaGemini) {
    return NextResponse.json({
      ok: true,
      engine: "gemini",
      translations: viaGemini,
    });
  }

  // 2. Tradução automática imediata sem chave extra (Google Translate GTX / MyMemory)
  const [en, es] = await Promise.all([
    translateStructViaGtx(input, "en"),
    translateStructViaGtx(input, "es"),
  ]);

  return NextResponse.json({
    ok: true,
    engine: "auto",
    translations: {
      "en-US": en,
      "es-ES": es,
    },
  });
}
