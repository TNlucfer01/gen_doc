import { beforeEach, describe, expect, it, vi } from "vitest";

const requireSessionMock = vi.fn();
const selectMock = vi.fn();
const updateMock = vi.fn();
const insertMock = vi.fn();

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
    update: (...args: unknown[]) => updateMock(...args),
    insert: (...args: unknown[]) => insertMock(...args),
  },
  withTransaction: vi.fn(),
}));

describe("Checklist DAL (TC-F08-03, TC-F08-05)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireSessionMock.mockResolvedValue({
      user: { id: "user-1", email: "founder@example.com", name: "Founder" },
    });
  });

  const existingItem = {
    id: "11111111-1111-4111-8111-111111111111",
    clientId: "22222222-2222-4222-8222-222222222222",
    section: "first_hour" as const,
    groupLabel: "1. Agreement signed",
    label: "Send it",
    dueAt: new Date("2026-12-01T11:00:00.000Z"),
    doneAt: null,
    doneBy: null,
    documentId: "33333333-3333-4333-8333-333333333333",
    marker: null,
    sort: 10,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  it("ticks item setting doneAt/doneBy and unticks back to open (TC-F08-03, TC-F08-05)", async () => {
    selectMock.mockReturnValue({
      from: () => ({
        where: () => ({
          limit: async () => [existingItem],
        }),
      }),
    });

    insertMock.mockReturnValue({ values: async () => undefined });

    updateMock.mockImplementation(() => ({
      set: (vals: { doneAt: Date | null; doneBy: string | null }) => ({
        where: () => ({
          returning: async () => [{ ...existingItem, doneAt: vals.doneAt, doneBy: vals.doneBy }],
        }),
      }),
    }));

    const { toggleClientChecklistItem } = await import("@/server/dal/checklist");

    const ticked = await toggleClientChecklistItem({ id: existingItem.id, done: true });
    expect(ticked.doneAt).not.toBeNull();
    expect(ticked.doneBy).toBe("user-1");

    const unticked = await toggleClientChecklistItem({ id: existingItem.id, done: false });
    expect(unticked.doneAt).toBeNull();
    expect(unticked.doneBy).toBeNull();
  });
});
