"use server";

import { cookies } from "next/headers";
import { verifyPortalPinSchema, type VerifyPortalPinInput } from "@/lib/portal";
import {
  PORTAL_SESSION_COOKIE_NAME,
  PORTAL_SESSION_MAX_AGE_SECONDS,
  createPortalSessionCookieValue,
} from "@/lib/portal-cookie";
import { actionFailure, actionSuccess, toActionError, type ActionResult } from "@/server/dal/_auth";
import { verifyPortalPinAttempt } from "@/server/dal/portal";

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
