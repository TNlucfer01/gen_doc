export default function PortalNotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50 px-4">
      <div className="max-w-sm rounded-xl border border-zinc-200 bg-white p-8 text-center shadow-xs">
        <h1 className="text-lg font-semibold text-zinc-900">This link is not available</h1>
        <p className="mt-2 text-sm text-zinc-600">
          This portal link may have expired, been disabled, or is incorrect. Please contact the team
          that shared it with you.
        </p>
      </div>
    </main>
  );
}
