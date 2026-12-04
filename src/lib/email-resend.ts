/**
 * E-mails transacionais gratuitos via Resend (3.000 e-mails/mês no plano Free).
 * Server-only — jamais importar em Client Components.
 */

interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
}

export async function sendTransactionalEmail({
  to,
  subject,
  html,
}: SendEmailParams): Promise<{ sent: boolean; mode: "live" | "skipped" }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from =
    process.env.EMAIL_FROM?.trim() ||
    "Dra. Letícia Cabeça <onboarding@resend.dev>";

  if (!apiKey) {
    return { sent: false, mode: "skipped" };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [to], subject, html }),
    });
    return { sent: res.ok, mode: "live" };
  } catch {
    return { sent: false, mode: "live" };
  }
}
