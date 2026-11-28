export default function DashboardLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-40 animate-pulse rounded-md bg-zinc-200" />
          <div className="h-4 w-72 animate-pulse rounded-md bg-zinc-100" />
        </div>
        <div className="h-9 w-28 animate-pulse rounded-lg bg-zinc-200" />
      </div>

      <div className="h-24 animate-pulse rounded-xl border border-zinc-200 bg-white p-4" />

      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-24 animate-pulse rounded-xl border border-zinc-200 bg-white p-4"
          />
        ))}
      </div>
    </div>
  );
}
