import { beforeEach, describe, expect, it, vi } from "vitest";
import { DalError } from "@/server/dal/_auth";

const requireSessionMock = vi.fn();
const withTransactionMock = vi.fn();
const selectMock = vi.fn();
const deleteMock = vi.fn();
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
    delete: (...args: unknown[]) => deleteMock(...args),
    update: (...args: unknown[]) => updateMock(...args),
    insert: (...args: unknown[]) => insertMock(...args),
  },
  withTransaction: (...args: unknown[]) => withTransactionMock(...args),
}));

const clientRow = {
  id: "11111111-1111-4111-8111-111111111111",
  status: "onboarding" as const,
  saidYesAt: new Date("2026-12-01T10:00:00.000Z"),
  startDate: "2026-12-01",
  fieldValues: {
    client_name: "Acme India",
    project_name: "Portal Rebuild",
    booking_link: "",
  },
  clientName: "Acme India",
  projectName: "Portal Rebuild",
  portalToken: "tok123",
  portalPinHash: "scrypt:abc:def",
  portalEnabled: true,
  pinFailedCount: 0,
  pinLockedUntil: null,
  createdBy: "user-1",
  archivedAt: null,
  createdAt: new Date("2026-12-01T10:00:00.000Z"),
  updatedAt: new Date("2026-12-01T10:00:00.000Z"),
};

describe("Client detail DAL (TC-F01-05, TC-F01-06)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireSessionMock.mockResolvedValue({
      user: { id: "user-1", email: "founder@example.com", name: "Founder" },
    });
  });

  it("refuses deleteClient unless typed confirmName matches exact clientName (TC-F01-05)", async () => {
    selectMock.mockReturnValue({
      from: () => ({
        where: () => ({
          limit: async () => [clientRow],
        }),
      }),
    });

    const { deleteClient } = await import("@/server/dal/clients");

    await expect(
      deleteClient({
        id: clientRow.id,
        confirmName: "Wrong Name",
      }),
    ).rejects.toThrowError(DalError);
    expect(deleteMock).not.toHaveBeenCalled();

    deleteMock.mockReturnValue({ where: async () => undefined });
    insertMock.mockReturnValue({ values: async () => undefined });

    const res = await deleteClient({
      id: clientRow.id,
      confirmName: "  Acme India  ",
    });
    expect(res).toEqual({ id: clientRow.id });
    expect(deleteMock).toHaveBeenCalledTimes(1);
  });

  it("keeps document snapshots intact by default when updating fields and refills only when requested (TC-F01-06)", async () => {
    const fieldRows = [
      {
        id: "f1",
        key: "booking_link",
        label: "Booking Link",
        type: "url",
        required: false,
        defaultValue: null,
        system: false,
        sort: 10,
        archivedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    let selectCount = 0;
    selectMock.mockImplementation(() => {
      const idx = selectCount++;
      if (idx === 0) {
        return {
          from: () => ({
            where: () => ({
              limit: async () => [clientRow],
            }),
          }),
        };
      }
      return {
        from: () => ({
          orderBy: async () => fieldRows,
        }),
      };
    });

    const docUpdateWhereMock = vi.fn(async () => undefined);
    withTransactionMock.mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) => {
      const tx = {
        update: vi.fn((table: unknown) => ({
          set: vi.fn((vals: Record<string, unknown>) => {
            if ("clientName" in vals) {
              return {
                where: () => ({
                  returning: async () => [{ ...clientRow, fieldValues: vals.fieldValues }],
                }),
              };
            }
            void table;
            return { where: docUpdateWhereMock };
          }),
        })),
        select: vi.fn(() => ({
          from: () => ({
            where: async () => [
              {
                id: "doc-1",
                clientId: clientRow.id,
                content: {
                  type: "doc",
                  content: [
                    {
                      type: "paragraph",
                      content: [{ type: "text", text: "Manual edit. Link: [Booking Link]" }],
                    },
                  ],
                },
              },
            ],
          }),
        })),
        insert: vi.fn(() => ({
          values: vi.fn(async () => undefined),
        })),
      };
      return callback(tx);
    });

    const { updateClientFields } = await import("@/server/dal/clients");

    const withoutRefill = await updateClientFields(
      {
        id: clientRow.id,
        clientName: "Acme India",
        projectName: "Portal Rebuild",
        saidYesAt: "2026-12-01T15:30",
        startDate: "2026-12-01",
        fieldValues: { booking_link: "https://cal.example.com/acme" },
        refillMissingMarkers: false,
      },
      "https://app.example.com",
    );

    expect(withoutRefill.refilledDocumentsCount).toBe(0);
    expect(docUpdateWhereMock).not.toHaveBeenCalled();

    selectCount = 0;
    const withRefill = await updateClientFields(
      {
        id: clientRow.id,
        clientName: "Acme India",
        projectName: "Portal Rebuild",
        saidYesAt: "2026-12-01T15:30",
        startDate: "2026-12-01",
        fieldValues: { booking_link: "https://cal.example.com/acme" },
        refillMissingMarkers: true,
      },
      "https://app.example.com",
    );

    expect(withRefill.refilledDocumentsCount).toBe(1);
    expect(docUpdateWhereMock).toHaveBeenCalledTimes(1);
  });
});
