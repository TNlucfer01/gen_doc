import { z } from "zod";
import { parseDateValue } from "@/lib/time";

export const PORTAL_MAX_FAILED_ATTEMPTS = 5;
export const PORTAL_LOCK_MINUTES = 15;

export const verifyPortalPinSchema = z.object({
  token: z.string().trim().min(10, "Invalid portal link.").max(128),
  pin: z
    .string()
    .trim()
    .regex(/^\d{4,6}$/, "Please enter your 4–6 digit PIN."),
});

export type VerifyPortalPinInput = z.infer<typeof verifyPortalPinSchema>;

export function getRemainingLockMinutes(
  pinLockedUntil: Date | string | null | undefined,
  now = new Date(),
): number {
  const lockedDate = parseDateValue(pinLockedUntil);
  if (!lockedDate) {
    return 0;
  }
  const diffMs = lockedDate.getTime() - now.getTime();
  if (diffMs <= 0) {
    return 0;
  }
  return Math.max(1, Math.ceil(diffMs / 60_000));
}
