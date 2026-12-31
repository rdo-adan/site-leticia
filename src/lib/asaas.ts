/**
 * Cliente oficial Asaas API v3 (Server-side ONLY).
 * Suporta Sandbox (https://api-sandbox.asaas.com/v3) e Produção (https://api.asaas.com/v3).
 */

const ASAAS_BASE_URL = (
  process.env.ASAAS_API_URL || "https://api-sandbox.asaas.com/v3"
).replace(/\/$/, "");

export function isAsaasConfigured(): boolean {
  return Boolean(process.env.ASAAS_API_KEY);
}

export function isAsaasSandbox(): boolean {
  return ASAAS_BASE_URL.includes("sandbox");
}

async function asaasFetch<T>(
  endpoint: string,
  init: RequestInit = {}
): Promise<T> {
  const apiKey = process.env.ASAAS_API_KEY;
  if (!apiKey) {
    throw new Error("ASAAS_API_KEY não configurada.");
  }

  const res = await fetch(`${ASAAS_BASE_URL}${endpoint}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      access_token: apiKey,
      ...(init.headers ?? {}),
    },
    cache: "no-store",
  });

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const firstErr =
      Array.isArray(body?.errors) && body.errors[0]?.description
        ? body.errors[0].description
        : `Asaas HTTP ${res.status}`;
    throw new Error(firstErr);
  }

  return body as T;
}

export interface AsaasCustomerInput {
  name: string;
  email: string;
  cpfCnpj: string;
  mobilePhone: string;
  externalReference?: string;
}

interface AsaasCustomerResponse {
  id: string;
  name: string;
  email: string;
}

export async function findOrCreateAsaasCustomer(
  input: AsaasCustomerInput
): Promise<string> {
  const search = await asaasFetch<{ data?: AsaasCustomerResponse[] }>(
    `/customers?cpfCnpj=${encodeURIComponent(input.cpfCnpj)}`
  );

  if (search.data && search.data.length > 0) {
    return search.data[0].id;
  }

  const created = await asaasFetch<AsaasCustomerResponse>("/customers", {
    method: "POST",
    body: JSON.stringify({
      name: input.name,
      email: input.email,
      cpfCnpj: input.cpfCnpj,
      mobilePhone: input.mobilePhone,
      externalReference: input.externalReference,
      notificationDisabled: false,
    }),
  });

  return created.id;
}

export interface AsaasPaymentInput {
  customerId: string;
  billingType: "PIX" | "CREDIT_CARD";
  valueReais: number;
  description: string;
  externalReference: string;
  dueDateIso: string; // YYYY-MM-DD
}

export interface AsaasPaymentResponse {
  id: string;
  status: string;
  invoiceUrl: string;
  value: number;
  billingType: string;
}

export async function createAsaasPayment(
  input: AsaasPaymentInput
): Promise<AsaasPaymentResponse> {
  return asaasFetch<AsaasPaymentResponse>("/payments", {
    method: "POST",
    body: JSON.stringify({
      customer: input.customerId,
      billingType: input.billingType,
      value: Number(input.valueReais.toFixed(2)),
      dueDate: input.dueDateIso,
      description: input.description,
      externalReference: input.externalReference,
    }),
  });
}

/** Dados de quem pagou (para enviar o material comprado). */
export async function getAsaasCustomer(
  customerId: string
): Promise<{ name: string; email: string }> {
  return asaasFetch(`/customers/${encodeURIComponent(customerId)}`);
}

/** Consulta a cobrança direto no Asaas: estorno ou exclusão valem na hora. */
export async function getAsaasPayment(
  paymentId: string
): Promise<{ status: string; externalReference: string | null }> {
  return asaasFetch(`/payments/${encodeURIComponent(paymentId)}`);
}

export interface AsaasPixQrCodeResponse {
  encodedImage: string; // Base64 PNG
  payload: string; // Pix Copia e Cola
  expirationDate: string;
}

export async function getAsaasPixQrCode(
  paymentId: string
): Promise<AsaasPixQrCodeResponse> {
  return asaasFetch<AsaasPixQrCodeResponse>(
    `/payments/${encodeURIComponent(paymentId)}/pixQrCode`
  );
}

/**
 * Comparação em tempo constante para validar o cabeçalho `asaas-access-token`
 * enviado nos webhooks do Asaas.
 */
export function verifyAsaasWebhookToken(receivedToken: string | null): boolean {
  const expected = process.env.ASAAS_WEBHOOK_TOKEN;
  if (!expected || !receivedToken) return false;
  if (expected.length !== receivedToken.length) return false;

  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ receivedToken.charCodeAt(i);
  }
  return diff === 0;
}
