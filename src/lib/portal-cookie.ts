import { createHmac, timingSafeEqual } from "node:crypto";

export const PORTAL_SESSION_COOKIE_NAME = "portal_session";
export const PORTAL_SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

interface PortalCookiePayload {
  clientId: string;
  token: string;
  exp: number;
}

function getPortalCookieSecret(): string {
  const configured = process.env.PORTAL_COOKIE_SECRET;
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("PORTAL_COOKIE_SECRET must be set in production.");
  }
  return "dev-only-portal-cookie-secret-do-not-use-in-prod";
}

function signPayloadEncoded(encodedPayload: string): string {
  return createHmac("sha256", getPortalCookieSecret()).update(encodedPayload).digest("base64url");
}

export function createPortalSessionCookieValue(
  clientId: string,
  token: string,
  nowMs = Date.now(),
): string {
  const payload: PortalCookiePayload = {
    clientId,
    token,
    exp: nowMs + PORTAL_SESSION_MAX_AGE_SECONDS * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = signPayloadEncoded(encoded);
  return `${encoded}.${sig}`;
}

export function verifyPortalSessionCookieValue(
  rawCookie: string | undefined | null,
  expectedClientId: string,
  expectedToken: string,
  nowMs = Date.now(),
): boolean {
  if (!rawCookie || typeof rawCookie !== "string") {
    return false;
  }

  const parts = rawCookie.split(".");
  if (parts.length !== 2) {
    return false;
  }

  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) {
    return false;
  }

  const expectedSig = signPayloadEncoded(encoded);
  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (providedBuf.length !== expectedBuf.length || !timingSafeEqual(providedBuf, expectedBuf)) {
    return false;
  }

  try {
    const json = Buffer.from(encoded, "base64url").toString("utf8");
    const parsed = JSON.parse(json) as Partial<PortalCookiePayload>;
    if (
      typeof parsed.clientId !== "string" ||
      typeof parsed.token !== "string" ||
      typeof parsed.exp !== "number"
    ) {
      return false;
    }

    if (parsed.clientId !== expectedClientId || parsed.token !== expectedToken) {
      return false;
    }

    return parsed.exp > nowMs;
  } catch {
    return false;
  }
}
