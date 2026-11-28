import type { ReactNode } from "react";
import { FounderShell } from "@/components/layout/founder-shell";
import { requireFounderSession } from "@/server/auth-session";
import { getSettings } from "@/server/dal/settings";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await requireFounderSession();
  let companyName = "Your Company";
  if (process.env.DATABASE_URL) {
    try {
      companyName = (await getSettings()).companyName;
    } catch {
      // Fallback to default brand mark if DB is unreachable or not yet migrated.
    }
  }

  return (
    <FounderShell user={session.user} companyName={companyName}>
      {children}
    </FounderShell>
  );
}
