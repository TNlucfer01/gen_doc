import { eq } from "drizzle-orm";
import { betterAuth, APIError } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { isEmailAllowed } from "@/lib/auth-allowlist";

function createAuth() {
  const secret =
    process.env.BETTER_AUTH_SECRET ??
    (process.env.NEXT_PHASE === "phase-production-build"
      ? "build-time-placeholder-secret-never-used-at-runtime"
      : undefined);
  const baseURL = process.env.BETTER_AUTH_URL;
  const googleClientId = process.env.GOOGLE_CLIENT_ID ?? "";
  const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET ?? "";

  return betterAuth({
    baseURL,
    secret,
    database: drizzleAdapter(db, {
      provider: "pg",
      schema,
    }),
    socialProviders: {
      google: {
        clientId: googleClientId,
        clientSecret: googleClientSecret,
      },
    },
    onAPIError: {
      errorURL: "/login",
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            if (!isEmailAllowed(user.email, process.env.ALLOWED_EMAILS)) {
              throw new APIError("FORBIDDEN", {
                message: "This account isn't allowed.",
              });
            }
          },
        },
      },
      session: {
        create: {
          before: async (session) => {
            const [existingUser] = await db
              .select({ email: schema.user.email })
              .from(schema.user)
              .where(eq(schema.user.id, session.userId))
              .limit(1);

            if (existingUser && !isEmailAllowed(existingUser.email, process.env.ALLOWED_EMAILS)) {
              throw new APIError("FORBIDDEN", {
                message: "This account isn't allowed.",
              });
            }
          },
        },
      },
    },
    plugins: [nextCookies()],
  });
}

export const auth = createAuth();
