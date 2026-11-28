import Link from "next/link";
import { requireFounderSession } from "@/server/auth-session";

export default async function DashboardPage() {
  const session = await requireFounderSession();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Dashboard</h1>
          <p className="mt-1 text-sm text-zinc-600">
            Welcome back, {session.user.name}. Track active onboarding clients at a glance.
          </p>
        </div>
        <Link
          href="/clients/new"
          className="inline-flex items-center rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
        >
          New client
        </Link>
      </div>

      <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center">
        <h2 className="text-base font-medium text-zinc-900">No clients yet</h2>
        <p className="mt-1 text-sm text-zinc-600">
          Create your first client to generate onboarding documents, checklist, and portal.
        </p>
        <Link
          href="/clients/new"
          className="mt-4 inline-flex items-center rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
        >
          Create your first client
        </Link>
      </div>
    </div>
  );
}
