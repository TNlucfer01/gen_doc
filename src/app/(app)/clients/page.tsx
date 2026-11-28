import { DashboardClient } from "@/components/dashboard/dashboard-client";
import { parseDashboardSearchParams } from "@/lib/clients-query";
import { requireFounderSession } from "@/server/auth-session";
import { listDashboardClients } from "@/server/dal/dashboard";

interface ClientsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function ClientsPage({ searchParams }: ClientsPageProps) {
  await requireFounderSession();
  const rawParams = await searchParams;
  const query = parseDashboardSearchParams(rawParams);
  const now = new Date();
  const data = await listDashboardClients(query, now);

  return (
    <DashboardClient
      query={data.query}
      items={data.items}
      totalMatching={data.totalMatching}
      totalPages={data.totalPages}
      tabCounts={data.tabCounts}
      initialNowIso={now.toISOString()}
      heading="Clients"
      subheading="Search, filter, and open client onboarding workspaces."
    />
  );
}
