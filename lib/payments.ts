import crypto from "crypto";
import * as Sentry from "@sentry/nextjs";

/**
 * Teya-köll eru oft gripin og breytt í vinaleg skilaboð til gests (t.d.
 * "reyndu aftur síðar") — án þessa myndu alvöru bilanir hjá Teya (t.d.
 * þeirra þjónn niðri) aldrei rata til Sentry, af því villan er aldrei
 * látin fljúga óséð upp í gegn. Þess vegna er hún tilkynnt hér, á
 * upprunastað, áður en henni er kastað áfram.
 */
function reportTeyaError(message: string, context: Record<string, unknown>): never {
  const err = new Error(message);
  Sentry.captureException(err, { extra: context });
  throw err;
}

function getSiteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

function isStaging() {
  return (process.env.TEYA_ENVIRONMENT ?? "staging") !== "production";
}

function getTeyaUrls() {
  return isStaging()
    ? { authUrl: "https://id.teya.xyz/oauth/v2/oauth-token", apiUrl: "https://api.teya.xyz" }
    : { authUrl: "https://id.teya.com/oauth/v2/oauth-token", apiUrl: "https://api.teya.com" };
}

/** Er búið að setja inn Teya-aðgangsgögn í umhverfisbreytur? */
export function isCardPaymentsConfigured() {
  return Boolean(process.env.TEYA_API_KEY && process.env.TEYA_API_SECRET);
}

/** Hlekkur sem óhætt er að birta gestum (t.d. í tölvupósti) — aðeins ef kortagreiðsla er virk. */
export function getCardPaymentUrl(cancelToken: string): string | null {
  if (!isCardPaymentsConfigured()) return null;
  return `${getSiteUrl()}/greida/${cancelToken}`;
}

/** Slóðir sem gestur er sendur á eftir að hafa lokið (eða hætt við) greiðslu hjá Teya. */
export function getReturnUrls(cancelToken: string) {
  const base = getSiteUrl();
  return {
    successUrl: `${base}/greida/${cancelToken}/tokst`,
    cancelUrl: `${base}/greida/${cancelToken}/hafnad`,
  };
}

export type CheckoutSessionInput = {
  bookingId: string;
  cancelToken: string;
  amountKronur: number;
  /** Okkar eigið einkvæma tilvísunarnúmer (sjá bookingReferenceCode) — sent sem merchant_reference svo greiðslan sé rekjanleg í kerfi Teya. */
  orderReference: string;
  description: string;
};

export type CheckoutSession = { url: string; reference: string };

let cachedToken: { token: string; expiresAt: number } | null = null;

async function getAccessToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 5000) {
    return cachedToken.token;
  }

  const { authUrl } = getTeyaUrls();
  const res = await fetch(authUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "MK-Bokanir/1.0",
    },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: process.env.TEYA_API_KEY!,
      client_secret: process.env.TEYA_API_SECRET!,
      scope: "checkout/sessions/create checkout/sessions/id/get",
    }),
  });

  if (!res.ok) {
    reportTeyaError("Teya OAuth villa", { status: res.status, body: await res.text() });
  }

  const data = (await res.json()) as { access_token: string; expires_in: number };
  cachedToken = { token: data.access_token, expiresAt: Date.now() + data.expires_in * 1000 };
  return data.access_token;
}

/**
 * Býr til hýsta greiðslusíðu hjá Teya fyrir eina bókun og skilar hlekk sem
 * gestur er sendur á. ISK hefur enga smærri einingu (engar aurar) svo
 * `value` er einfaldlega heil krónutala, án margföldunar.
 */
export async function createCheckoutSession(input: CheckoutSessionInput): Promise<CheckoutSession> {
  if (!isCardPaymentsConfigured()) {
    throw new Error("CARD_PAYMENTS_NOT_CONFIGURED");
  }

  const token = await getAccessToken();
  const { apiUrl } = getTeyaUrls();
  const { successUrl, cancelUrl } = getReturnUrls(input.cancelToken);

  const res = await fetch(`${apiUrl}/v2/checkout/sessions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      "Idempotency-Key": crypto.randomUUID(),
      "User-Agent": "MK-Bokanir/1.0",
    },
    body: JSON.stringify({
      amount: { currency: "ISK", value: input.amountKronur },
      type: "SALE",
      success_url: successUrl,
      cancel_url: cancelUrl,
      merchant_reference: input.orderReference,
      metadata: { bookingId: input.bookingId },
      ...(process.env.TEYA_MERCHANT_ID ? { store_id: process.env.TEYA_MERCHANT_ID } : {}),
    }),
  });

  if (!res.ok) {
    reportTeyaError("Teya villa við að stofna greiðslu", {
      status: res.status,
      body: await res.text(),
      bookingId: input.bookingId,
    });
  }

  const data = (await res.json()) as { session_id: string; session_url: string };
  return { url: data.session_url, reference: data.session_id };
}

export type CheckoutSessionStatus = {
  sessionStatus: "ACTIVE" | "PROCESSING" | "COMPLETED" | "EXPIRED";
  paymentStatus: "NONE" | "SUCCESS" | "FAILED" | null;
};

/**
 * Sækir núverandi stöðu greiðslulotu beint hjá Teya — notað sem öryggisnet
 * á skila-/villusíðum gestsins ef vefkrókurinn er seinni í svifum en
 * síðuhleðslan sjálf (eða berst alls ekki, t.d. ef greiðsla mistókst —
 * Teya sendir ekki vefkrók fyrir mistekna greiðslu, bara staðfesta).
 */
export async function getCheckoutSessionStatus(sessionId: string): Promise<CheckoutSessionStatus> {
  const token = await getAccessToken();
  const { apiUrl } = getTeyaUrls();
  const res = await fetch(`${apiUrl}/v2/checkout/sessions/${sessionId}`, {
    headers: { Authorization: `Bearer ${token}`, "User-Agent": "MK-Bokanir/1.0" },
  });

  if (!res.ok) {
    reportTeyaError("Teya villa við að sækja stöðu", { status: res.status, body: await res.text(), sessionId });
  }

  const data = (await res.json()) as { session_status: string; payment_status?: string };
  return {
    sessionStatus: data.session_status as CheckoutSessionStatus["sessionStatus"],
    paymentStatus: (data.payment_status as CheckoutSessionStatus["paymentStatus"]) ?? null,
  };
}

/**
 * Teya Business Portal sýnir dreifilykilinn sem hráan base64-texta, án
 * "-----BEGIN PUBLIC KEY-----" umgjarðar — Node þarf hana til að lesa
 * lykilinn. Ef umgjörðin er þegar til staðar (t.d. verið límt inn með
 * línuskiptingum) er henni skilað óbreyttri.
 */
function toPemPublicKey(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.includes("BEGIN PUBLIC KEY")) {
    return trimmed.includes("\\n") ? trimmed.replace(/\\n/g, "\n") : trimmed;
  }
  const body = trimmed.match(/.{1,64}/g)?.join("\n") ?? trimmed;
  return `-----BEGIN PUBLIC KEY-----\n${body}\n-----END PUBLIC KEY-----`;
}

/**
 * Staðfestir undirskrift vefkróks frá Teya (haus `x-teya-signature`,
 * RSASSA-PKCS1-v1_5/SHA-256 yfir hráa beiðnitextann — ekki endurraðað JSON).
 * Dreifilykillinn (public key) kemur úr stjórnborði Teya þegar vefkrókurinn
 * er stofnaður þar.
 */
export function verifyWebhookSignature(rawBody: string, signatureBase64: string | null): boolean {
  const publicKeyRaw = process.env.TEYA_WEBHOOK_PUBLIC_KEY;
  if (!publicKeyRaw || !signatureBase64) return false;
  try {
    const verifier = crypto.createVerify("RSA-SHA256");
    verifier.update(rawBody);
    verifier.end();
    return verifier.verify(toPemPublicKey(publicKeyRaw), signatureBase64, "base64");
  } catch {
    return false;
  }
}
