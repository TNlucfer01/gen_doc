import { requireFounderSession } from "@/server/auth-session";

export default async function DashboardPage() {
  const session = await requireFounderSession();

  return (
    <main className="mx-auto max-w-6xl px-6 py-8">
      <h1 className="text-2xl font-semibold text-zinc-900">Dashboard</h1>
      <p className="mt-2 text-sm text-zinc-600">Signed in as {session.user.name}.</p>
    </main>
  );
}
