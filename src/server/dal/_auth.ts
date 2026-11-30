import "server-only";

import { ZodError } from "zod";
import { logger } from "@/lib/logger";
import { getFounderSession, type FounderSession } from "@/server/auth-session";

export type ActionErrorCode =
  "UNAUTHENTICATED" | "FORBIDDEN" | "NOT_FOUND" | "VALIDATION" | "CONFLICT" | "RATE_LIMITED";

export interface ActionErrorPayload {
  code: ActionErrorCode;
  message: string;
  fieldErrors?: Record<string, string[]>;
}

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: ActionErrorPayload };

export class DalError extends Error {
  readonly code: ActionErrorCode;
  readonly fieldErrors?: Record<string, string[]>;

  constructor(code: ActionErrorCode, message: string, fieldErrors?: Record<string, string[]>) {
    super(message);
    this.name = "DalError";
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export async function requireDalFounderSession(
  readSession: () => Promise<FounderSession | null> = getFounderSession,
): Promise<FounderSession> {
  const session = await readSession();
  if (!session) {
    throw new DalError("UNAUTHENTICATED", "Founder sign-in required.");
  }
  return session;
}

export function actionSuccess<T>(data: T): ActionResult<T> {
  return { ok: true, data };
}

export function actionFailure<T = never>(
  code: ActionErrorCode,
  message: string,
  fieldErrors?: Record<string, string[]>,
): ActionResult<T> {
  return {
    ok: false,
    error: fieldErrors ? { code, message, fieldErrors } : { code, message },
  };
}

export function toActionError<T = never>(error: unknown, context: string): ActionResult<T> {
  if (error instanceof DalError) {
    return actionFailure(error.code, error.message, error.fieldErrors);
  }
  if (error instanceof ZodError) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of error.issues) {
      const key = issue.path.join(".") || "_root";
      const existing = fieldErrors[key] ?? [];
      existing.push(issue.message);
      fieldErrors[key] = existing;
    }
    return actionFailure("VALIDATION", "Please check the highlighted fields.", fieldErrors);
  }

  logger.error("Unexpected Server Action error", { context, error });
  return actionFailure("CONFLICT", "Unable to save changes. Please try again.");
}
