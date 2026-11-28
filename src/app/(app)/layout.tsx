import type { ReactNode } from "react";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { requireFounderSession } from "@/server/auth-session";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await requireFounderSession();

  return (
    <div className="min-h-screen bg-zinc-50">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <span className="text-sm font-semibold text-zinc-900">Client Onboarding Service App</span>
          <div className="flex items-center gap-4">
            <span className="text-sm text-zinc-600">{session.user.email}</span>
            <SignOutButton />
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}
