import { redirect } from "next/navigation";
import { LoginCard } from "@/components/auth/login-card";
import { getFounderSession } from "@/server/auth-session";

function mapLoginError(rawError: string | string[] | undefined): string | undefined {
  const code = Array.isArray(rawError) ? rawError[0] : rawError;
  if (!code) {
    return undefined;
  }

  const normalized = code.toLowerCase();
  if (
    normalized.includes("forbidden") ||
    normalized.includes("allowed") ||
    normalized.includes("unable_to_create_user")
  ) {
    return "This account isn't allowed.";
  }
  if (normalized.includes("access_denied") || normalized.includes("cancel")) {
    return "Google sign-in was cancelled.";
  }

  return "Google sign-in failed. Please try again.";
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getFounderSession();
  if (session) {
    redirect("/");
  }

  const resolvedParams = await searchParams;
  const errorMessage = mapLoginError(resolvedParams.error);

  return <LoginCard errorMessage={errorMessage} />;
}
