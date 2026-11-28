// @vitest-environment node

import type { SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildDashboardHref,
  buildIlikeSearchPattern,
  escapeLikePattern,
  parseDashboardSearchParams,
} from "@/lib/clients-query";

const requireSessionMock = vi.fn();
const executeMock = vi.fn();

vi.mock("@/server/dal/_auth", async () => {
  const actual = await vi.importActual<typeof import("@/server/dal/_auth")>("@/server/dal/_auth");
  return {
    ...actual,
    requireDalFounderSession: (...args: unknown[]) => requireSessionMock(...args),
  };
});

vi.mock("@/db", () => ({
  db: {
    execute: (...args: unknown[]) => executeMock(...args),
  },
}));

describe("Dashboard & Search DAL (T-M3-07, T-M3-08 / TC-F14-01..04, TC-F15-01..03)", () => {
  const dialect = new PgDialect();

  beforeEach(() => {
    vi.clearAllMocks();
    requireSessionMock.mockResolvedValue({
      user: { id: "user-1", email: "founder@example.com", name: "Founder" },
    });
  });

  it("escapes LIKE metacharacters (%, _, \\) cleanly (TC-F15-02)", () => {
    expect(escapeLikePattern("50% discount_v1\\india")).toBe("50\\% discount\\_v1\\\\india");
    expect(buildIlikeSearchPattern("   ")).toBeNull();
    expect(buildIlikeSearchPattern("  50%  ")).toBe("%50\\%%");
  });

  it("parses and builds URL query parameters safely with defaults", () => {
    expect(parseDashboardSearchParams({})).toEqual({
      status: "all",
      sort: "overdue",
      overdueOnly: false,
      q: "",
      page: 1,
    });

    expect(
      parseDashboardSearchParams({
        status: "INVALID",
        sort: "bogus",
        overdue: "1",
        q: "  acme@india.com ",
        page: "-3",
      }),
    ).toEqual({
      status: "all",
      sort: "overdue",
      overdueOnly: true,
      q: "acme@india.com",
      page: 1,
    });

    expect(buildDashboardHref("/", { status: "all", sort: "overdue", q: "", page: 1 })).toBe("/");
    expect(
      buildDashboardHref("/", {
        status: "onboarding",
        sort: "newest",
        overdueOnly: true,
        q: "acme",
        page: 2,
      }),
    ).toBe("/?status=onboarding&sort=newest&overdue=1&q=acme&page=2");
  });

  it("runs a constant 2-query aggregated load with escaped ILIKE search, sort, badges, and pagination (TC-F14-01..03, TC-F15-01..02)", async () => {
    const capturedSqls: Array<{ sql: string; params: unknown[] }> = [];

    executeMock.mockImplementation(async (querySql: SQL) => {
      capturedSqls.push(dialect.sqlToQuery(querySql));
      if (capturedSqls.length === 1) {
        return {
          rows: [
            {
              onboarding_count: 18,
              active_count: 12,
              all_count: 30,
              archived_count: 2,
            },
          ],
        };
      }
      return {
        rows: [
          {
            id: "11111111-1111-4111-8111-111111111111",
            status: "onboarding",
            client_name: "50% Labs",
            project_name: "Portal V2",
            said_yes_at: "2026-12-01T10:00:00.000Z",
            start_date: "2026-12-02",
            portal_enabled: true,
            portal_token: "tok_50_pct",
            archived_at: null,
            updated_at: "2026-12-01T11:00:00.000Z",
            checklist_total: 21,
            checklist_done: 7,
            overdue_count: 2,
            overdue_first_hour_count: 1,
            overdue_first_week_count: 1,
            next_due_at: "2026-12-01T11:00:00.000Z",
            agreement_accepted: true,
            agreement_accepted_at: "2026-12-01T10:30:00.000Z",
            deposit_paid: true,
            last_activity_at: "2026-12-01T12:00:00.000Z",
          },
        ],
      };
    });

    const { listDashboardClients } = await import("@/server/dal/dashboard");
    const res = await listDashboardClients(
      {
        status: "all",
        sort: "overdue",
        overdueOnly: false,
        q: "50%",
        page: 2,
      },
      new Date("2026-12-01T12:30:00.000Z"),
    );

    expect(executeMock).toHaveBeenCalledTimes(2);
    expect(res.totalMatching).toBe(30);
    expect(res.totalPages).toBe(2);
    expect(res.tabCounts).toEqual({
      onboarding: 18,
      active: 12,
      all: 30,
      archived: 2,
    });

    expect(res.items[0]).toMatchObject({
      clientName: "50% Labs",
      checklistTotalCount: 21,
      checklistDoneCount: 7,
      overdueCount: 2,
      agreementAccepted: true,
      depositPaid: true,
    });

    const mainQuery = capturedSqls[1];
    expect(mainQuery?.sql).toContain("ILIKE");
    expect(mainQuery?.sql).toContain("ESCAPE '\\'");
    expect(mainQuery?.sql).toContain("LIMIT $7");
    expect(mainQuery?.sql).toContain("OFFSET $8");
    expect(mainQuery?.params).toContain("%50\\%%");
    expect(mainQuery?.params.slice(-2)).toEqual([25, 25]);
  });
});
