import { z } from "zod";
import type { ClientStatusValue } from "@/lib/clients";

export const DASHBOARD_STATUS_TABS = ["onboarding", "active", "all", "archived"] as const;
export type DashboardStatusTab = (typeof DASHBOARD_STATUS_TABS)[number];

export const DASHBOARD_STATUS_TAB_LABELS: Record<DashboardStatusTab, string> = {
  onboarding: "Onboarding",
  active: "Active",
  all: "All",
  archived: "Archived",
};

export const DASHBOARD_SORTS = ["overdue", "newest", "name"] as const;
export type DashboardSortValue = (typeof DASHBOARD_SORTS)[number];

export const DASHBOARD_SORT_LABELS: Record<DashboardSortValue, string> = {
  overdue: "Most overdue",
  newest: "Newest yes",
  name: "Name",
};

export const DASHBOARD_PAGE_SIZE = 25;

export interface DashboardQuery {
  status: DashboardStatusTab;
  sort: DashboardSortValue;
  overdueOnly: boolean;
  q: string;
  page: number;
}

export interface DashboardTabCounts {
  onboarding: number;
  active: number;
  all: number;
  archived: number;
}

export interface DashboardClientRowDto {
  id: string;
  status: ClientStatusValue;
  clientName: string;
  projectName: string;
  saidYesAt: string;
  startDate: string;
  portalEnabled: boolean;
  portalToken: string;
  archivedAt: string | null;
  checklistTotalCount: number;
  checklistDoneCount: number;
  overdueCount: number;
  overdueFirstHourCount: number;
  overdueFirstWeekCount: number;
  nextDueAt: string | null;
  agreementAccepted: boolean;
  agreementAcceptedAt: string | null;
  depositPaid: boolean;
  lastActivityAt: string;
}

export interface DashboardQueryResult {
  query: DashboardQuery;
  items: DashboardClientRowDto[];
  totalMatching: number;
  totalPages: number;
  tabCounts: DashboardTabCounts;
}

const rawStringSchema = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((value) => (Array.isArray(value) ? value[0] : value) ?? "");

export function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, (char) => `\\${char}`);
}

export function buildIlikeSearchPattern(rawQuery: string): string | null {
  const trimmed = rawQuery.trim();
  if (!trimmed) {
    return null;
  }
  return `%${escapeLikePattern(trimmed)}%`;
}

export function parseDashboardSearchParams(
  raw: Record<string, string | string[] | undefined>,
): DashboardQuery {
  const statusRaw = rawStringSchema.parse(raw.status).trim().toLowerCase();
  const sortRaw = rawStringSchema.parse(raw.sort).trim().toLowerCase();
  const overdueRaw = rawStringSchema.parse(raw.overdue).trim().toLowerCase();
  const qRaw = rawStringSchema.parse(raw.q).trim().slice(0, 100);
  const pageRaw = Number.parseInt(rawStringSchema.parse(raw.page).trim(), 10);

  const status = (DASHBOARD_STATUS_TABS as readonly string[]).includes(statusRaw)
    ? (statusRaw as DashboardStatusTab)
    : "all";

  const sort = (DASHBOARD_SORTS as readonly string[]).includes(sortRaw)
    ? (sortRaw as DashboardSortValue)
    : "overdue";

  const overdueOnly = overdueRaw === "1" || overdueRaw === "true";
  const page = Number.isFinite(pageRaw) && pageRaw >= 1 ? pageRaw : 1;

  return {
    status,
    sort,
    overdueOnly,
    q: qRaw,
    page,
  };
}

export function buildDashboardHref(basePath: string, query: Partial<DashboardQuery>): string {
  const params = new URLSearchParams();
  if (query.status && query.status !== "all") {
    params.set("status", query.status);
  }
  if (query.sort && query.sort !== "overdue") {
    params.set("sort", query.sort);
  }
  if (query.overdueOnly) {
    params.set("overdue", "1");
  }
  if (query.q?.trim()) {
    params.set("q", query.q.trim());
  }
  if (query.page && query.page > 1) {
    params.set("page", String(query.page));
  }
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}
