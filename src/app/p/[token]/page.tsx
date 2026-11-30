import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { PortalHomeView, getPortalTodayIst } from "@/components/portal/portal-home-view";
import { PortalPinScreen } from "@/components/portal/portal-pin-screen";
import { PORTAL_SESSION_COOKIE_NAME, verifyPortalSessionCookieValue } from "@/lib/portal-cookie";
import { getFounderSession } from "@/server/auth-session";
import { getPortalGateByToken, loadPortalWorkspace } from "@/server/dal/portal";

interface PortalPageProps {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ preview?: string }>;
}

export default async function PortalPage({ params, searchParams }: PortalPageProps) {
  const { token } = await params;
  const query = await searchParams;

  const gate = await getPortalGateByToken(token);
  if (!gate) {
    notFound();
  }

  const wantsPreview = query.preview === "1";
  const founderSession = wantsPreview ? await getFounderSession() : null;
  const isFounderPreview = Boolean(wantsPreview && founderSession);

  if (!isFounderPreview) {
    const cookieStore = await cookies();
    const rawCookie = cookieStore.get(PORTAL_SESSION_COOKIE_NAME)?.value;
    const isAuthorized = verifyPortalSessionCookieValue(rawCookie, gate.clientId, gate.token);

    if (!isAuthorized) {
      return (
        <PortalPinScreen
          token={gate.token}
          companyName={gate.brand.companyName}
          logoDataUrl={gate.brand.logoDataUrl}
          brandColor={gate.brand.brandColor}
          projectName={gate.projectName}
          initialLockedMinutes={gate.pinLockedMinutesLeft}
        />
      );
    }
  }

  const workspace = await loadPortalWorkspace(gate.token, { isFounderPreview });
  if (!workspace) {
    notFound();
  }

  return (
    <PortalHomeView
      workspace={workspace}
      isFounderPreview={isFounderPreview}
      todayIso={getPortalTodayIst()}
    />
  );
}
