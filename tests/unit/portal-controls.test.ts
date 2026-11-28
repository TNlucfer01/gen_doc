import { beforeEach, describe, expect, it, vi } from "vitest";
import { verifyPortalPin } from "@/lib/portal-pin";
import { DalError } from "@/server/dal/_auth";

const requireSessionMock = vi.fn();
const withTransactionMock = vi.fn();
const selectMock = vi.fn();
const updateMock = vi.fn();
const insertMock = vi.fn();
const deleteMock = vi.fn();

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
    delete: (...args: unknown[]) => deleteMock(...args),
  },
  withTransaction: (...args: unknown[]) => withTransactionMock(...args),
}));

const lockedClientRow = {
  id: "11111111-1111-4111-8111-111111111111",
  status: "onboarding" as const,
  saidYesAt: new Date("2026-12-01T10:00:00.000Z"),
  startDate: "2026-12-01",
  fieldValues: {
    client_name: "Acme India",
    project_name: "Portal Rebuild",
  },
  clientName: "Acme India",
  projectName: "Portal Rebuild",
  portalToken: "tok123",
  portalPinHash: "scrypt:old:hash",
  portalEnabled: true,
  pinFailedCount: 5,
  pinLockedUntil: new Date("2026-12-01T10:30:00.000Z"),
  createdBy: "user-1",
  archivedAt: null,
  createdAt: new Date("2026-12-01T10:00:00.000Z"),
  updatedAt: new Date("2026-12-01T10:00:00.000Z"),
};

describe("Founder portal controls DAL (T-M3-05 / TC-F05-07, TC-F07-01..02)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireSessionMock.mockResolvedValue({
      user: { id: "user-1", email: "founder@example.com", name: "Founder" },
    });
  });

  it("resets portal PIN, clears failed attempts/lock, and logs activity (TC-F05-07)", async () => {
    selectMock.mockReturnValue({
      from: () => ({
        where: () => ({
          limit: async () => [lockedClientRow],
        }),
      }),
    });

    let updatedValues: Record<string, unknown> | null = null;
    updateMock.mockImplementation(() => ({
      set: (vals: Record<string, unknown>) => {
        updatedValues = vals;
        return {
          where: () => ({
            returning: async () => [{ ...lockedClientRow, ...vals }],
          }),
        };
      },
    }));

    const loggedActivities: Array<Record<string, unknown>> = [];
    insertMock.mockImplementation(() => ({
      values: async (vals: Record<string, unknown>) => {
        loggedActivities.push(vals);
        return undefined;
      },
    }));

    const { resetClientPortalPin } = await import("@/server/dal/clients");
    const result = await resetClientPortalPin({ id: lockedClientRow.id });

    expect(result.portalPin).toMatch(/^\d{6}$/);
    expect(updatedValues).toBeTruthy();
    expect(updatedValues!.pinFailedCount).toBe(0);
    expect(updatedValues!.pinLockedUntil).toBeNull();
    expect(typeof updatedValues!.portalPinHash).toBe("string");
    expect(await verifyPortalPin(result.portalPin, String(updatedValues!.portalPinHash))).toBe(
      true,
    );
    expect(loggedActivities).toHaveLength(1);
    expect(loggedActivities[0]?.action).toBe("client.pin_reset");
  });

  it("toggles portalEnabled and logs client.portal_toggled", async () => {
    selectMock.mockReturnValue({
      from: () => ({
        where: () => ({
          limit: async () => [lockedClientRow],
        }),
      }),
    });

    updateMock.mockImplementation(() => ({
      set: (vals: Record<string, unknown>) => ({
        where: () => ({
          returning: async () => [{ ...lockedClientRow, ...vals }],
        }),
      }),
    }));

    const loggedActivities: Array<Record<string, unknown>> = [];
    insertMock.mockImplementation(() => ({
      values: async (vals: Record<string, unknown>) => {
        loggedActivities.push(vals);
        return undefined;
      },
    }));

    const { toggleClientPortal } = await import("@/server/dal/clients");
    const updated = await toggleClientPortal({ id: lockedClientRow.id, enabled: false });

    expect(updated.portalEnabled).toBe(false);
    expect(loggedActivities[0]?.action).toBe("client.portal_toggled");
    expect(loggedActivities[0]?.meta).toEqual({ enabled: false });
  });

  it("throws NOT_FOUND when resetting PIN for unknown client", async () => {
    selectMock.mockReturnValue({
      from: () => ({
        where: () => ({
          limit: async () => [],
        }),
      }),
    });

    const { resetClientPortalPin } = await import("@/server/dal/clients");
    await expect(
      resetClientPortalPin({ id: "99999999-9999-4999-8999-999999999999" }),
    ).rejects.toThrowError(DalError);
  });

  it("toggles showInPortal on client documents for first-week visibility (TC-F07-01, TC-F07-02)", async () => {
    const docRow = {
      id: "22222222-2222-4222-8222-222222222222",
      clientId: lockedClientRow.id,
      templateId: "33333333-3333-4333-8333-333333333333",
      kind: "strategy_agenda" as const,
      title: "Strategy Call Agenda",
      content: {
        type: "doc",
        content: [{ type: "paragraph", content: [{ type: "text", text: "Agenda" }] }],
      },
      showInPortal: false,
      lockedAt: null,
      updatedBy: "user-1",
      createdAt: new Date("2026-12-01T10:00:00.000Z"),
      updatedAt: new Date("2026-12-01T10:00:00.000Z"),
    };

    let selectCount = 0;
    selectMock.mockImplementation(() => {
      const idx = selectCount++;
      if (idx === 0) {
        return {
          from: () => ({
            where: () => ({
              limit: async () => [docRow],
            }),
          }),
        };
      }
      if (idx === 1) {
        return {
          from: () => ({
            orderBy: async () => [],
          }),
        };
      }
      return {
        from: () => ({
          where: () => ({
            limit: async () => [],
          }),
        }),
      };
    });

    updateMock.mockImplementation(() => ({
      set: (vals: Record<string, unknown>) => ({
        where: () => ({
          returning: async () => [{ ...docRow, ...vals }],
        }),
      }),
    }));

    insertMock.mockReturnValue({ values: async () => undefined });

    const { toggleDocumentPortalVisibility } = await import("@/server/dal/documents");
    const shown = await toggleDocumentPortalVisibility({
      id: docRow.id,
      showInPortal: true,
    });

    expect(shown.showInPortal).toBe(true);
    expect(shown.kind).toBe("strategy_agenda");
  });
});
