import "server-only";

import { sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import type { ClientStatusValue } from "@/lib/clients";
import {
  DASHBOARD_PAGE_SIZE,
  buildIlikeSearchPattern,
  type DashboardClientRowDto,
  type DashboardQuery,
  type DashboardQueryResult,
  type DashboardTabCounts,
} from "@/lib/clients-query";
import { parseDateValue } from "@/lib/time";
import { requireDalFounderSession } from "./_auth";

interface RawDashboardSqlRow extends Record<string, unknown> {
  id: string;
  status: ClientStatusValue;
  client_name: string;
  project_name: string;
  said_yes_at: Date | string;
  start_date: Date | string;
  portal_enabled: boolean;
  portal_token: string;
  archived_at: Date | string | null;
  updated_at: Date | string;
  checklist_total: number | string;
  checklist_done: number | string;
  overdue_count: number | string;
  overdue_first_hour_count: number | string;
  overdue_first_week_count: number | string;
  next_due_at: Date | string | null;
  agreement_accepted: boolean;
  agreement_accepted_at: Date | string | null;
  deposit_paid: boolean;
  last_activity_at: Date | string;
}

interface RawTabCountRow extends Record<string, unknown> {
  onboarding_count: number | string;
  active_count: number | string;
  all_count: number | string;
  archived_count: number | string;
}

function toIsoTimestamp(value: Date | string | null | undefined): string | null {
  if (!value) {
    return null;
  }
  const parsed = parseDateValue(value instanceof Date ? value : String(value));
  return parsed ? parsed.toISOString() : null;
}

function toIsoDateOnly(value: Date | string): string {
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  return String(value).slice(0, 10);
}

function extractRows<T extends Record<string, unknown>>(rawResult: unknown): T[] {
  if (Array.isArray(rawResult)) {
    return rawResult as T[];
  }
  if (rawResult && typeof rawResult === "object" && "rows" in rawResult) {
    const candidate = (rawResult as { rows?: unknown }).rows;
    if (Array.isArray(candidate)) {
      return candidate as T[];
    }
  }
  return [];
}

function buildSearchCondition(pattern: string | null): SQL {
  if (!pattern) {
    return sql`TRUE`;
  }
  return sql`(
    c.client_name ILIKE ${pattern} ESCAPE '\\'
    OR c.project_name ILIKE ${pattern} ESCAPE '\\'
    OR COALESCE(c.field_values->>'client_email', '') ILIKE ${pattern} ESCAPE '\\'
  )`;
}

function buildStatusCondition(status: DashboardQuery["status"]): SQL {
  switch (status) {
    case "onboarding":
      return sql`c.status = 'onboarding' AND c.archived_at IS NULL`;
    case "active":
      return sql`c.status = 'active' AND c.archived_at IS NULL`;
    case "archived":
      return sql`(c.status = 'archived' OR c.archived_at IS NOT NULL)`;
    case "all":
    default:
      return sql`c.status != 'archived' AND c.archived_at IS NULL`;
  }
}

function buildOrderByClause(sort: DashboardQuery["sort"]): SQL {
  switch (sort) {
    case "newest":
      return sql`c.said_yes_at DESC, c.created_at DESC`;
    case "name":
      return sql`LOWER(c.client_name) ASC, c.said_yes_at DESC`;
    case "overdue":
    default:
      return sql`COALESCE(ca.overdue_count, 0) DESC, COALESCE(ca.overdue_first_hour_count, 0) DESC, ca.next_due_at ASC NULLS LAST, c.said_yes_at DESC`;
  }
}

export function mapRawDashboardRow(row: RawDashboardSqlRow): DashboardClientRowDto {
  const saidYesAt = toIsoTimestamp(row.said_yes_at) ?? new Date(0).toISOString();
  const updatedAt = toIsoTimestamp(row.updated_at) ?? saidYesAt;

  return {
    id: String(row.id),
    status: row.status,
    clientName: String(row.client_name),
    projectName: String(row.project_name),
    saidYesAt,
    startDate: toIsoDateOnly(row.start_date),
    portalEnabled: Boolean(row.portal_enabled),
    portalToken: String(row.portal_token),
    archivedAt: toIsoTimestamp(row.archived_at),
    checklistTotalCount: Number(row.checklist_total ?? 0),
    checklistDoneCount: Number(row.checklist_done ?? 0),
    overdueCount: Number(row.overdue_count ?? 0),
    overdueFirstHourCount: Number(row.overdue_first_hour_count ?? 0),
    overdueFirstWeekCount: Number(row.overdue_first_week_count ?? 0),
    nextDueAt: toIsoTimestamp(row.next_due_at),
    agreementAccepted: Boolean(row.agreement_accepted),
    agreementAcceptedAt: toIsoTimestamp(row.agreement_accepted_at),
    depositPaid: Boolean(row.deposit_paid),
    lastActivityAt: toIsoTimestamp(row.last_activity_at) ?? updatedAt,
  };
}

export async function listDashboardClients(
  query: DashboardQuery,
  now = new Date(),
): Promise<DashboardQueryResult> {
  await requireDalFounderSession();

  const nowIso = now.toISOString();
  const pattern = buildIlikeSearchPattern(query.q);
  const searchCond = buildSearchCondition(pattern);
  const statusCond = buildStatusCondition(query.status);
  const overdueCond = query.overdueOnly ? sql`COALESCE(ca.overdue_count, 0) > 0` : sql`TRUE`;
  const orderBySql = buildOrderByClause(query.sort);
  const offset = (query.page - 1) * DASHBOARD_PAGE_SIZE;

  const countsQuery = sql`
    WITH checklist_overdue AS (
      SELECT
        client_id,
        COUNT(*) FILTER (WHERE done_at IS NULL AND due_at < ${nowIso}::timestamptz)::int AS overdue_count
      FROM client_checklist_item
      GROUP BY client_id
    )
    SELECT
      COUNT(*) FILTER (WHERE c.status = 'onboarding' AND c.archived_at IS NULL)::int AS onboarding_count,
      COUNT(*) FILTER (WHERE c.status = 'active' AND c.archived_at IS NULL)::int AS active_count,
      COUNT(*) FILTER (WHERE c.status != 'archived' AND c.archived_at IS NULL)::int AS all_count,
      COUNT(*) FILTER (WHERE c.status = 'archived' OR c.archived_at IS NOT NULL)::int AS archived_count
    FROM client c
    LEFT JOIN checklist_overdue ca ON ca.client_id = c.id
    WHERE ${searchCond}
      AND ${overdueCond}
  `;

  const rowsQuery = sql`
    WITH checklist_agg AS (
      SELECT
        client_id,
        COUNT(*)::int AS checklist_total,
        COUNT(*) FILTER (WHERE done_at IS NOT NULL)::int AS checklist_done,
        COUNT(*) FILTER (WHERE done_at IS NULL AND due_at < ${nowIso}::timestamptz)::int AS overdue_count,
        COUNT(*) FILTER (WHERE section = 'first_hour' AND done_at IS NULL AND due_at < ${nowIso}::timestamptz)::int AS overdue_first_hour_count,
        COUNT(*) FILTER (WHERE section = 'first_week' AND done_at IS NULL AND due_at < ${nowIso}::timestamptz)::int AS overdue_first_week_count,
        MIN(due_at) FILTER (WHERE done_at IS NULL) AS next_due_at,
        COALESCE(BOOL_OR(marker = 'agreement_signed' AND done_at IS NOT NULL), FALSE) AS checklist_agreement_signed,
        COALESCE(BOOL_OR(marker = 'deposit_paid' AND done_at IS NOT NULL), FALSE) AS deposit_paid
      FROM client_checklist_item
      GROUP BY client_id
    ),
    acceptance_agg AS (
      SELECT
        cd.client_id,
        TRUE AS has_acceptance,
        MAX(aa.accepted_at) AS agreement_accepted_at
      FROM client_document cd
      INNER JOIN agreement_acceptance aa ON aa.client_document_id = cd.id
      GROUP BY cd.client_id
    ),
    activity_agg AS (
      SELECT
        client_id,
        MAX(at) AS last_activity_at
      FROM activity_log
      WHERE client_id IS NOT NULL
      GROUP BY client_id
    )
    SELECT
      c.id,
      c.status,
      c.client_name,
      c.project_name,
      c.said_yes_at,
      c.start_date,
      c.portal_enabled,
      c.portal_token,
      c.archived_at,
      c.updated_at,
      COALESCE(ca.checklist_total, 0)::int AS checklist_total,
      COALESCE(ca.checklist_done, 0)::int AS checklist_done,
      COALESCE(ca.overdue_count, 0)::int AS overdue_count,
      COALESCE(ca.overdue_first_hour_count, 0)::int AS overdue_first_hour_count,
      COALESCE(ca.overdue_first_week_count, 0)::int AS overdue_first_week_count,
      ca.next_due_at,
      (COALESCE(ca.checklist_agreement_signed, FALSE) OR COALESCE(aa.has_acceptance, FALSE)) AS agreement_accepted,
      aa.agreement_accepted_at,
      COALESCE(ca.deposit_paid, FALSE) AS deposit_paid,
      COALESCE(act.last_activity_at, c.updated_at) AS last_activity_at
    FROM client c
    LEFT JOIN checklist_agg ca ON ca.client_id = c.id
    LEFT JOIN acceptance_agg aa ON aa.client_id = c.id
    LEFT JOIN activity_agg act ON act.client_id = c.id
    WHERE ${statusCond}
      AND ${searchCond}
      AND ${overdueCond}
    ORDER BY ${orderBySql}
    LIMIT ${DASHBOARD_PAGE_SIZE}
    OFFSET ${offset}
  `;

  const [countsRaw, rowsRaw] = await Promise.all([db.execute(countsQuery), db.execute(rowsQuery)]);

  const countRow = extractRows<RawTabCountRow>(countsRaw)[0];
  const tabCounts: DashboardTabCounts = {
    onboarding: Number(countRow?.onboarding_count ?? 0),
    active: Number(countRow?.active_count ?? 0),
    all: Number(countRow?.all_count ?? 0),
    archived: Number(countRow?.archived_count ?? 0),
  };

  const totalMatching = tabCounts[query.status];
  const totalPages = Math.max(1, Math.ceil(totalMatching / DASHBOARD_PAGE_SIZE));
  const items = extractRows<RawDashboardSqlRow>(rowsRaw).map(mapRawDashboardRow);

  return {
    query,
    items,
    totalMatching,
    totalPages,
    tabCounts,
  };
}
