import "server-only";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { isEmailAllowed } from "@/lib/auth-allowlist";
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

  const session = await params.readSession();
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

/**
 * Returns the authenticated founder session if present and currently allow-listed,
 * otherwise returns `null` (re-checking ALLOWED_EMAILS on every read per F-13).
 */
export async function getFounderSession(): Promise<FounderSession | null> {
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
