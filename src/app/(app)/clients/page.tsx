import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CLIENT_STATUS_LABELS } from "@/lib/clients";
import { formatIstDate } from "@/lib/time";
import { cn } from "@/lib/utils";
import { requireFounderSession } from "@/server/auth-session";
import { listClients } from "@/server/dal/clients";

export default async function ClientsPage() {
  await requireFounderSession();
  const clients = await listClients(true);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Clients</h1>
          <p className="mt-1 text-sm text-zinc-600">
            Create and manage client onboarding workspaces.
          </p>
        </div>
        <Link href="/clients/new" className={cn(buttonVariants({ variant: "default" }))}>
          New client
        </Link>
      </div>

      {clients.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center">
            <p className="text-sm text-zinc-600">No clients yet.</p>
            <Link
              href="/clients/new"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mt-3")}
            >
              Create your first client
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="divide-y divide-zinc-200 pt-4">
            {clients.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/clients/${item.id}`}
                      className="font-medium text-zinc-900 hover:underline"
                    >
                      {item.clientName}
                    </Link>
                    <Badge variant={item.status === "archived" ? "outline" : "secondary"}>
                      {CLIENT_STATUS_LABELS[item.status]}
                    </Badge>
                  </div>
                  <p className="text-xs text-zinc-500">
                    {item.projectName} · Start {formatIstDate(item.startDate)}
                  </p>
                </div>
                <Link
                  href={`/clients/${item.id}`}
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                >
                  Open
                </Link>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
