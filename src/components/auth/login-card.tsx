interface LoginCardProps {
  errorMessage?: string;
}

export function LoginCard({ errorMessage }: LoginCardProps) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-4">
      <div className="w-full max-w-sm rounded-lg border border-zinc-200 bg-white p-8 shadow-sm">
        <div className="mb-6 text-center">
          <p className="text-xs font-semibold tracking-wider text-blue-600 uppercase">
            Founder Workspace
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-zinc-900">Sign in</h1>
          <p className="mt-1 text-sm text-zinc-600">Client Onboarding Service App</p>
        </div>
        {errorMessage ? (
          <div
            role="alert"
            className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {errorMessage}
          </div>
        ) : null}
        <button
          type="button"
          className="flex w-full items-center justify-center rounded-md bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800"
        >
          Continue with Google
        </button>
      </div>
    </main>
  );
}
