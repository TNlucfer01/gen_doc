"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import {
  acceptAgreementSchema,
  verifyPortalPinSchema,
  type AcceptAgreementInput,
  type VerifyPortalPinInput,
} from "@/lib/portal";
import {
  PORTAL_SESSION_COOKIE_NAME,
  PORTAL_SESSION_MAX_AGE_SECONDS,
  createPortalSessionCookieValue,
  verifyPortalSessionCookieValue,
} from "@/lib/portal-cookie";
import { actionFailure, actionSuccess, toActionError, type ActionResult } from "@/server/dal/_auth";
import { getPortalGateByToken, verifyPortalPinAttempt } from "@/server/dal/portal";
import {
  acceptPortalAgreement,
  normalizePortalRequestIp,
  type AcceptPortalAgreementResult,
} from "@/server/dal/portal-agreement";

export async function unlockPortalWithPinAction(
  rawInput: VerifyPortalPinInput,
): Promise<ActionResult<{ unlocked: true }>> {
  try {
    const parsed = verifyPortalPinSchema.parse(rawInput);
    const attempt = await verifyPortalPinAttempt(parsed.token, parsed.pin);

    if (!attempt.ok) {
      if (attempt.reason === "not_found") {
        return actionFailure("NOT_FOUND", "This portal link is not available.");
      }
      if (attempt.reason === "locked") {
        return actionFailure(
          "RATE_LIMITED",
          `Too many incorrect attempts. Try again in ${attempt.lockedMinutesLeft} minute${attempt.lockedMinutesLeft === 1 ? "" : "s"}.`,
        );
      }
      return actionFailure(
        "VALIDATION",
        `Incorrect PIN. ${attempt.attemptsRemaining} attempt${attempt.attemptsRemaining === 1 ? "" : "s"} remaining before temporary lock.`,
      );
    }

    const cookieStore = await cookies();
    cookieStore.set(
      PORTAL_SESSION_COOKIE_NAME,
      createPortalSessionCookieValue(attempt.clientId, attempt.token),
      {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: `/p/${attempt.token}`,
        maxAge: PORTAL_SESSION_MAX_AGE_SECONDS,
      },
    );

    return actionSuccess({ unlocked: true });
  } catch (error) {
    return toActionError(error, "portal.unlockPin");
  }
}

export async function acceptPortalAgreementAction(
  rawInput: AcceptAgreementInput,
): Promise<ActionResult<AcceptPortalAgreementResult>> {
  try {
    const parsed = acceptAgreementSchema.parse(rawInput);

    const gate = await getPortalGateByToken(parsed.token);
    if (!gate) {
      return actionFailure("NOT_FOUND", "This portal link is not available.");
    }

    const cookieStore = await cookies();
    const rawCookie = cookieStore.get(PORTAL_SESSION_COOKIE_NAME)?.value;
    if (!verifyPortalSessionCookieValue(rawCookie, gate.clientId, gate.token)) {
      return actionFailure("UNAUTHENTICATED", "Please verify your portal PIN first.");
    }

    const requestHeaders = await headers();
    const ip = normalizePortalRequestIp(
      requestHeaders.get("x-nf-client-connection-ip") ?? requestHeaders.get("x-forwarded-for"),
    );
    const userAgent = requestHeaders.get("user-agent")?.slice(0, 500) ?? null;

    const result = await acceptPortalAgreement({
      token: parsed.token,
      documentId: parsed.documentId,
      typedName: parsed.typedName,
      agreed: true,
      expectedUpdatedAt: parsed.expectedUpdatedAt,
      ip,
      userAgent,
    });

    revalidatePath(`/p/${parsed.token}`);
    revalidatePath(`/p/${parsed.token}/documents/${parsed.documentId}`);
    revalidatePath(`/clients/${result.clientId}`);
    revalidatePath("/");

    return actionSuccess(result);
  } catch (error) {
    return toActionError(error, "portal.acceptAgreement");
  }
}
