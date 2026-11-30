"use client";

import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Plus,
  Search,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { CLIENT_STATUS_LABELS } from "@/lib/clients";
import {
  DASHBOARD_PAGE_SIZE,
  DASHBOARD_SORTS,
  DASHBOARD_SORT_LABELS,
  DASHBOARD_STATUS_TABS,
  DASHBOARD_STATUS_TAB_LABELS,
  buildDashboardHref,
  type DashboardClientRowDto,
  type DashboardQuery,
  type DashboardSortValue,
  type DashboardStatusTab,
  type DashboardTabCounts,
} from "@/lib/clients-query";
import { formatElapsedSince, formatIstDate, formatIstDateTime } from "@/lib/time";
import { cn } from "@/lib/utils";

interface DashboardClientProps {
  query: DashboardQuery;
  items: DashboardClientRowDto[];
  totalMatching: number;
  totalPages: number;
  tabCounts: DashboardTabCounts;
  initialNowIso: string;
  heading?: string;
  subheading?: string;
}

export function DashboardClient({
  query,
  items,
  totalMatching,
  totalPages,
  tabCounts,
  initialNowIso,
  heading = "Dashboard",
  subheading = "Track active client onboarding, overdue tasks, agreements, and payments.",
}: DashboardClientProps) {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const [searchText, setSearchText] = useState(query.q);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const referenceNow = new Date(initialNowIso);

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  function navigateWithQuery(patch: Partial<DashboardQuery>) {
    const next: DashboardQuery = {
      ...query,
      ...patch,
    };
    const href = buildDashboardHref(pathname, next);
    router.replace(href);
  }

  function handleSearchChange(nextValue: string) {
    setSearchText(nextValue);
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    debounceRef.current = setTimeout(() => {
      navigateWithQuery({ q: nextValue, page: 1 });
    }, 300);
  }

  function handleClearSearch() {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    setSearchText("");
    navigateWithQuery({ q: "", page: 1 });
  }

  const startIndex = totalMatching === 0 ? 0 : (query.page - 1) * DASHBOARD_PAGE_SIZE + 1;
  const endIndex = Math.min(totalMatching, query.page * DASHBOARD_PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">{heading}</h1>
          <p className="mt-1 text-sm text-zinc-600">{subheading}</p>
        </div>

        <Link href="/clients/new" className={cn(buttonVariants({ variant: "default" }))}>
          <Plus className="size-4" />
          New client
        </Link>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-3.5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="tablist"
            aria-label="Client status filter"
          >
            {DASHBOARD_STATUS_TABS.map((tab: DashboardStatusTab) => {
              const isSelected = query.status === tab;
              const count = tabCounts[tab];
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => navigateWithQuery({ status: tab, page: 1 })}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition",
                    isSelected
                      ? "bg-zinc-900 text-white"
                      : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200",
                  )}
                >
                  <span>{DASHBOARD_STATUS_TAB_LABELS[tab]}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-xs",
                      isSelected ? "bg-zinc-700 text-zinc-100" : "bg-white text-zinc-600",
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-zinc-700">
              <Checkbox
                checked={query.overdueOnly}
                onCheckedChange={(checked) =>
                  navigateWithQuery({ overdueOnly: Boolean(checked), page: 1 })
                }
              />
              <span>Overdue only</span>
            </label>

            <div className="flex items-center gap-1.5">
              <label htmlFor="dashboard-sort-select" className="text-xs font-medium text-zinc-500">
                Sort
              </label>
              <select
                id="dashboard-sort-select"
                value={query.sort}
                onChange={(event) =>
                  navigateWithQuery({
                    sort: event.target.value as DashboardSortValue,
                    page: 1,
                  })
                }
                className="h-8 rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {DASHBOARD_SORTS.map((sortKey) => (
                  <option key={sortKey} value={sortKey}>
                    {DASHBOARD_SORT_LABELS[sortKey]}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (debounceRef.current) {
              clearTimeout(debounceRef.current);
            }
            navigateWithQuery({ q: searchText, page: 1 });
          }}
          className="relative flex items-center"
        >
          <Search className="pointer-events-none absolute left-3 size-4 text-zinc-400" />
          <Input
            type="search"
            aria-label="Search clients"
            placeholder="Search by client name, project, or email..."
            value={searchText}
            onChange={(event) => handleSearchChange(event.target.value)}
            className="pr-20 pl-9"
          />
          {searchText ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label="Clear search"
              onClick={handleClearSearch}
              className="absolute right-1.5 h-7 px-2 text-xs text-zinc-600"
            >
              <X className="size-3.5" />
              Clear
            </Button>
          ) : null}
        </form>
      </div>

      {items.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center" data-testid="dashboard-empty-state">
            {query.q ? (
              <div className="space-y-3">
                <p className="text-sm font-medium text-zinc-900">
                  No clients match &ldquo;{query.q}&rdquo;.
                </p>
                <p className="text-xs text-zinc-500">
                  Try another search term or clear your active filter.
                </p>
                <Button type="button" variant="outline" size="sm" onClick={handleClearSearch}>
                  Clear search
                </Button>
              </div>
            ) : query.overdueOnly ? (
              <div className="space-y-3">
                <p className="text-sm font-medium text-zinc-900">
                  No clients have overdue checklist tasks right now.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => navigateWithQuery({ overdueOnly: false, page: 1 })}
                >
                  Show all clients
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm font-medium text-zinc-900">No clients yet.</p>
                <p className="text-xs text-zinc-500">
                  Create your first client to generate onboarding docs, timeline, and portal link.
                </p>
                <Link
                  href="/clients/new"
                  className={cn(buttonVariants({ variant: "default", size: "sm" }))}
                >
                  <Plus className="size-3.5" />
                  Create your first client
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const pct =
              item.checklistTotalCount > 0
                ? Math.round((item.checklistDoneCount / item.checklistTotalCount) * 100)
                : 0;

            return (
              <Card
                key={item.id}
                className={cn(
                  "transition hover:border-zinc-300",
                  item.overdueCount > 0 ? "border-red-200" : "border-zinc-200",
                )}
              >
                <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/clients/${item.id}`}
                        className="text-base font-semibold text-zinc-900 hover:underline"
                      >
                        {item.clientName}
                      </Link>

                      <Badge variant={item.status === "archived" ? "outline" : "secondary"}>
                        {CLIENT_STATUS_LABELS[item.status]}
                      </Badge>

                      {item.overdueCount > 0 ? (
                        <Badge
                          variant="destructive"
                          data-testid={`client-overdue-badge-${item.id}`}
                          className="gap-1"
                        >
                          <AlertTriangle className="size-3" />
                          {item.overdueCount} overdue
                        </Badge>
                      ) : null}

                      {item.agreementAccepted ? (
                        <Badge
                          variant="outline"
                          className="border-emerald-200 bg-emerald-50 text-emerald-800"
                        >
                          <CheckCircle2 className="mr-1 size-3" />
                          Agreement accepted
                        </Badge>
                      ) : null}

                      {item.depositPaid ? (
                        <Badge
                          variant="outline"
                          className="border-blue-200 bg-blue-50 text-blue-800"
                        >
                          <CreditCard className="mr-1 size-3" />
                          Deposit paid
                        </Badge>
                      ) : null}
                    </div>

                    <p className="text-sm text-zinc-700">{item.projectName}</p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3.5" />
                        Yes {formatElapsedSince(item.saidYesAt, referenceNow)} · Start{" "}
                        {formatIstDate(item.startDate)}
                      </span>
                      <span>Last activity {formatIstDateTime(item.lastActivityAt)}</span>
                    </div>
                  </div>

                  <div className="flex w-full flex-col gap-2 sm:w-56 sm:items-end">
                    <div className="flex w-full items-center justify-between text-xs text-zinc-600">
                      <span>Checklist</span>
                      <span className="font-medium text-zinc-900">
                        {item.checklistDoneCount}/{item.checklistTotalCount} ({pct}%)
                      </span>
                    </div>
                    <div
                      className="h-2 w-full overflow-hidden rounded-full bg-zinc-100"
                      role="progressbar"
                      aria-valuenow={pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className={cn(
                          "h-full transition-all",
                          item.overdueCount > 0 ? "bg-red-500" : "bg-emerald-600",
                        )}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <Link
                      href={`/clients/${item.id}`}
                      className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mt-1")}
                    >
                      Open workspace
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {totalMatching > 0 ? (
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-4 text-xs text-zinc-600"
          data-testid="dashboard-pagination"
        >
          <span>
            Showing {startIndex}–{endIndex} of {totalMatching} client
            {totalMatching === 1 ? "" : "s"}
          </span>

          {totalPages > 1 ? (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={query.page <= 1}
                onClick={() => navigateWithQuery({ page: Math.max(1, query.page - 1) })}
              >
                <ChevronLeft className="size-3.5" />
                Previous
              </Button>
              <span>
                Page {query.page} of {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={query.page >= totalPages}
                onClick={() => navigateWithQuery({ page: Math.min(totalPages, query.page + 1) })}
              >
                Next
                <ChevronRight className="size-3.5" />
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
