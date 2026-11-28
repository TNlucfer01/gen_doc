import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTimelineTemplateItemSchema } from "@/lib/timeline";

const requireSessionMock = vi.fn();
const withTransactionMock = vi.fn();
const selectMock = vi.fn();

vi.mock("@/server/dal/_auth", async () => {
  const actual = await vi.importActual<typeof import("@/server/dal/_auth")>("@/server/dal/_auth");
  return {
    ...actual,
    requireDalFounderSession: (...args: unknown[]) => requireSessionMock(...args),
  };
});

vi.mock("@/db", () => ({
  db: {
    select: (...args: unknown[]) => selectMock(...args),
  },
  withTransaction: (...args: unknown[]) => withTransactionMock(...args),
}));

describe("Timeline DAL & validation (TC-F12-01..03)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireSessionMock.mockResolvedValue({
      user: { id: "user-1", email: "founder@example.com", name: "Founder" },
    });
  });

  it("rejects negative day offsets in timeline template items", () => {
    expect(
      createTimelineTemplateItemSchema.safeParse({ label: "Bad", dayOffset: -1 }).success,
    ).toBe(false);
    expect(
      createTimelineTemplateItemSchema.safeParse({ label: "Kickoff", dayOffset: 0 }).success,
    ).toBe(true);
  });

  it("recalculates client timeline dates from start_date + dayOffset inside a transaction (TC-F12-03)", async () => {
    let selectIdx = 0;
    selectMock.mockImplementation(() => {
      const idx = selectIdx++;
      if (idx === 0) {
        return {
          from: () => ({
            where: () => ({
              limit: async () => [
                {
                  id: "11111111-1111-4111-8111-111111111111",
                  startDate: "2026-12-01",
                },
              ],
            }),
          }),
        };
      }
      return {
        from: () => ({
          orderBy: async () => [
            { id: "t1", label: "Kickoff", dayOffset: 0, sort: 10 },
            { id: "t2", label: "First progress update", dayOffset: 7, sort: 20 },
          ],
        }),
      };
    });

    const deletedWhere = vi.fn(async () => undefined);
    withTransactionMock.mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) => {
      const tx = {
        delete: () => ({ where: deletedWhere }),
        insert: () => ({
          values: (vals: unknown) => {
            if (!Array.isArray(vals)) return Promise.resolve();
            return {
              returning: async () =>
                (vals as Array<{ label: string; date: string; sort: number }>).map((row, idx) => ({
                  id: `item-${idx}`,
                  clientId: "11111111-1111-4111-8111-111111111111",
                  label: row.label,
                  date: row.date,
                  sort: row.sort,
                })),
            };
          },
        }),
      };
      return callback(tx);
    });

    const { recalculateClientTimeline } = await import("@/server/dal/timeline");
    const rows = await recalculateClientTimeline({
      clientId: "11111111-1111-4111-8111-111111111111",
    });

    expect(deletedWhere).toHaveBeenCalledTimes(1);
    expect(rows).toEqual([
      {
        id: "item-0",
        clientId: "11111111-1111-4111-8111-111111111111",
        label: "Kickoff",
        date: "2026-12-01",
        sort: 10,
      },
      {
        id: "item-1",
        clientId: "11111111-1111-4111-8111-111111111111",
        label: "First progress update",
        date: "2026-12-08",
        sort: 20,
      },
    ]);
  });
});
