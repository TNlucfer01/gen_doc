import "server-only";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { isEmailAllowed } from "@/lib/auth-allowlist";
import { logger } from "@/lib/logger";
import { auth } from "@/server/auth";

export interface FounderSession {
  user: {
    id: string;
    email: string;
    name: string;
    image?: string | null;
  };
  session: {
    id: string;
    userId: string;
    expiresAt: Date;
  };
}

async function readSessionWithRetry(
  readSession: () => Promise<FounderSession | null>,
): Promise<FounderSession | null> {
  try {
    return await readSession();
  } catch (firstError) {
    await new Promise((resolve) => setTimeout(resolve, 150));
    try {
      return await readSession();
    } catch (retryError) {
      logger.error("Founder session lookup failed after retry", {
        firstError: firstError instanceof Error ? firstError.message : "unknown",
        retryError: retryError instanceof Error ? retryError.message : "unknown",
      });
      return null;
    }
  }
}

/**
 * Resolves and validates the founder session against Better Auth and `ALLOWED_EMAILS`.
 * Exported helper enables pure unit testing with mocked dependencies.
 */
export async function resolveFounderSession(params: {
  hasCookie: boolean;
  readSession: () => Promise<FounderSession | null>;
  revokeSession: () => Promise<void>;
  allowedEmailsRaw?: string;
}): Promise<FounderSession | null> {
  if (!params.hasCookie) {
    return null;
  }

  const session = await readSessionWithRetry(params.readSession);
  if (!session) {
    return null;
  }

  if (!isEmailAllowed(session.user.email, params.allowedEmailsRaw)) {
    try {
      await params.revokeSession();
    } catch {
      // Best-effort revocation; caller still denies access.
    }
    return null;
  }

  return session;
}

const getCachedFounderSession = cache(async (): Promise<FounderSession | null> => {
  const cookieStore = await cookies();
  const hasAuthCookie = cookieStore
    .getAll()
    .some((cookie) => cookie.name.endsWith("better-auth.session_token"));

  if (!hasAuthCookie) {
    return null;
  }

  const headerStore = await headers();

  return resolveFounderSession({
    hasCookie: hasAuthCookie,
    readSession: async () => auth.api.getSession({ headers: headerStore }),
    revokeSession: async () => {
      await auth.api.signOut({ headers: headerStore });
    },
    allowedEmailsRaw: process.env.ALLOWED_EMAILS,
  });
});

/**
 * Returns the authenticated founder session if present and currently allow-listed,
 * memoized per React render pass via `cache()` and re-checking `ALLOWED_EMAILS` every request.
 */
export async function getFounderSession(): Promise<FounderSession | null> {
  return getCachedFounderSession();
}

/**
 * Guards founder Server Components/layouts, redirecting unauthenticated or
 * removed founders to `/login`.
 */
export async function requireFounderSession(): Promise<FounderSession> {
  const session = await getFounderSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}
