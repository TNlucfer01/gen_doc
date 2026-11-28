import Link from "next/link";

export default function ClientsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Clients</h1>
          <p className="mt-1 text-sm text-zinc-600">
            Create and manage client onboarding workspaces.
          </p>
        </div>
        <Link
          href="/clients/new"
          className="inline-flex items-center rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
        >
          New client
        </Link>
      </div>
    </div>
  );
}
