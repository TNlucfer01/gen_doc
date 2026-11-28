import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

export default async function AppLayout({ children }: { children: ReactNode }) {
  // Temporary check replaced with Better Auth session verification in T-M1-07.
  const cookieStore = await cookies();
  const hasSessionCookie = cookieStore.has("better-auth.session_token");
  if (!hasSessionCookie) {
    redirect("/login");
  }

  return <div className="min-h-screen bg-zinc-50">{children}</div>;
}
