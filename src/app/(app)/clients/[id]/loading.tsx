export default function ClientWorkspaceLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading client workspace">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-56 animate-pulse rounded-md bg-zinc-200" />
          <div className="h-4 w-72 animate-pulse rounded-md bg-zinc-100" />
        </div>
        <div className="flex gap-2">
          <div className="h-8 w-28 animate-pulse rounded-lg bg-zinc-200" />
          <div className="h-8 w-28 animate-pulse rounded-lg bg-zinc-200" />
        </div>
      </div>

      <div className="h-10 w-full max-w-lg animate-pulse rounded-lg bg-zinc-200" />
      <div className="h-64 animate-pulse rounded-xl border border-zinc-200 bg-white p-4" />
    </div>
  );
}
