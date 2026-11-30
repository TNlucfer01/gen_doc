import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formatActivityEntry } from "@/lib/activity-format";
import type { ActivityLogDto } from "@/server/dal/dto";

const selectMock = vi.fn();
const insertMock = vi.fn();
const requireSessionMock = vi.fn();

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
    insert: (...args: unknown[]) => insertMock(...args),
  },
}));

describe("Activity history DAL & formatting (T-M4-06 / TC-F16-01..02)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    requireSessionMock.mockResolvedValue({
      user: { id: "user-1", email: "asha@example.com", name: "Asha Rao" },
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("debounces document.edited to at most once per 10 minutes per document per founder (TC-F16-02)", async () => {
    const insertedEvents: Array<{ at: Date; action: string }> = [];

    selectMock.mockImplementation(() => ({
      from: () => ({
        where: () => ({
          limit: async () => {
            const cutoff = Date.now() - 10 * 60 * 1000;
            const hit = insertedEvents.find((ev) => ev.at.getTime() >= cutoff);
            return hit ? [{ id: "existing" }] : [];
          },
        }),
      }),
    }));

    insertMock.mockImplementation(() => ({
      values: async (vals: { action: string }) => {
        insertedEvents.push({ at: new Date(), action: vals.action });
        return undefined;
      },
    }));

    const { logActivity } = await import("@/server/dal/activity");
    vi.setSystemTime(new Date("2026-12-01T10:00:00.000Z"));

    // Simulate autosaves at t=0, t=3m, t=8m, t=12m, t=15m across 15 minutes
    for (const min of [0, 3, 8, 12, 15]) {
      vi.setSystemTime(new Date(Date.UTC(2026, 11, 1, 10, min, 0)));
      await logActivity({
        clientId: "client-1",
        actorType: "user",
        actorUserId: "user-1",
        action: "document.edited",
        targetType: "client_document",
        targetId: "doc-1",
        meta: { title: "Welcome Document" },
      });
    }

    // t=0 inserts; t=3, t=8 suppressed (<10m); t=12 inserts (12m >= 10m); t=15 suppressed -> max 2 entries!
    expect(insertedEvents).toHaveLength(2);
  });

  it("formats entries with actor names, clickable target links, and (deleted) markers (TC-F16-01)", async () => {
    selectMock.mockReturnValue({
      from: () => ({
        leftJoin: () => ({
          where: () => ({
            orderBy: () => ({
              limit: () => ({
                offset: async () => [
                  {
                    log: {
                      id: "log-1",
                      clientId: "c1",
                      actorType: "user",
                      actorUserId: "u1",
                      action: "document.exported",
                      targetType: "client_document",
                      targetId: "doc-1",
                      meta: { format: "pdf", title: "Welcome Document" },
                      at: new Date("2026-12-01T10:30:00.000Z"),
                    },
                    userName: "Asha Rao",
                  },
                  {
                    log: {
                      id: "log-2",
                      clientId: "c1",
                      actorType: "user",
                      actorUserId: "u1",
                      action: "document.deleted",
                      targetType: "client_document",
                      targetId: "doc-deleted",
                      meta: { title: "Old Draft" },
                      at: new Date("2026-12-01T10:20:00.000Z"),
                    },
                    userName: "Asha Rao",
                  },
                  {
                    log: {
                      id: "log-3",
                      clientId: "c1",
                      actorType: "client",
                      actorUserId: null,
                      action: "agreement.accepted",
                      targetType: "client_document",
                      targetId: "doc-2",
                      meta: { typedName: "Riya Sharma" },
                      at: new Date("2026-12-01T10:15:00.000Z"),
                    },
                    userName: null,
                  },
                ],
              }),
            }),
          }),
        }),
      }),
    });

    const { listClientActivity } = await import("@/server/dal/activity");
    const entries: ActivityLogDto[] = await listClientActivity("c1", 50, 0);
    expect(entries).toHaveLength(3);
    expect(entries[0]?.actorName).toBe("Asha Rao");
    expect(entries[2]?.actorName).toBe("Client");

    const docsById = new Map([["doc-1", { id: "doc-1", title: "Welcome Document" }]]);
    const pdfEntry = formatActivityEntry(entries[0]!, "c1", docsById);
    expect(pdfEntry.actor).toBe("Asha Rao");
    expect(pdfEntry.description).toBe("downloaded Welcome Document as PDF");
    expect(pdfEntry.targetHref).toBe("/clients/c1/documents/doc-1");
    expect(pdfEntry.targetDeleted).toBe(false);

    const deletedEntry = formatActivityEntry(entries[1]!, "c1", docsById);
    expect(deletedEntry.targetHref).toBeNull();
    expect(deletedEntry.targetDeleted).toBe(true);
  });
});
