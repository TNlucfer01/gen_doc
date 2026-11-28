import type { ReactNode } from "react";
import { FounderShell } from "@/components/layout/founder-shell";
import { requireFounderSession } from "@/server/auth-session";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await requireFounderSession();

  return <FounderShell user={session.user}>{children}</FounderShell>;
}
