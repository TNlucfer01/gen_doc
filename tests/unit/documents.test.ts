import { beforeEach, describe, expect, it, vi } from "vitest";
import { DalError } from "@/server/dal/_auth";

const requireSessionMock = vi.fn();
const selectMock = vi.fn();
const updateMock = vi.fn();
const deleteMock = vi.fn();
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
    delete: (...args: unknown[]) => deleteMock(...args),
    insert: (...args: unknown[]) => insertMock(...args),
  },
}));

const unlockedDocRow = {
  id: "22222222-2222-4222-8222-222222222222",
  clientId: "11111111-1111-4111-8111-111111111111",
  templateId: "33333333-3333-4333-8333-333333333333",
  kind: "welcome" as const,
  title: "Welcome Document",
  content: {
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text: "Hi" }] }],
  },
  showInPortal: true,
  lockedAt: null,
  updatedBy: "user-1",
  createdAt: new Date("2026-12-01T10:00:00.000Z"),
  updatedAt: new Date("2026-12-01T10:00:00.000Z"),
};

describe("Client documents DAL (T-M2-12 / TC-F10-01, TC-F10-05)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireSessionMock.mockResolvedValue({
      user: { id: "user-1", email: "founder@example.com", name: "Founder" },
    });
  });

  it("refuses editing or deleting a locked agreement document (TC-F10-05)", async () => {
    const lockedDoc = { ...unlockedDocRow, kind: "agreement" as const, lockedAt: new Date() };
    selectMock.mockReturnValue({
      from: () => ({
        where: () => ({
          limit: async () => [lockedDoc],
        }),
      }),
    });

    const { deleteClientDocument, updateClientDocument } = await import("@/server/dal/documents");

    await expect(
      updateClientDocument({
        id: lockedDoc.id,
        title: "Attempted Edit",
      }),
    ).rejects.toThrowError(DalError);
    expect(updateMock).not.toHaveBeenCalled();

    await expect(deleteClientDocument({ id: lockedDoc.id })).rejects.toThrowError(DalError);
    expect(deleteMock).not.toHaveBeenCalled();
  });

  it("persists edits on an unlocked document and records activity (TC-F10-01)", async () => {
    let selectIdx = 0;
    selectMock.mockImplementation(() => {
      const idx = selectIdx++;
      if (idx === 0) {
        return {
          from: () => ({
            where: () => ({
              limit: async () => [unlockedDocRow],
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

    const updatedContent = {
      type: "doc" as const,
      content: [{ type: "paragraph", content: [{ type: "text", text: "Updated welcome copy" }] }],
    };

    updateMock.mockReturnValue({
      set: () => ({
        where: () => ({
          returning: async () => [
            { ...unlockedDocRow, title: "Welcome v2", content: updatedContent },
          ],
        }),
      }),
    });
    insertMock.mockReturnValue({ values: async () => undefined });

    const { updateClientDocument } = await import("@/server/dal/documents");
    const saved = await updateClientDocument({
      id: unlockedDocRow.id,
      title: "Welcome v2",
      content: updatedContent,
    });

    expect(saved.title).toBe("Welcome v2");
    expect(JSON.stringify(saved.content)).toContain("Updated welcome copy");
    expect(insertMock).toHaveBeenCalled();
  });

  it("generates dated title when adding a progress_update document from template", async () => {
    let selectIdx = 0;
    selectMock.mockImplementation(() => {
      const idx = selectIdx++;
      if (idx === 0) {
        return {
          from: () => ({
            where: () => ({
              limit: async () => [
                {
                  id: unlockedDocRow.clientId,
                  clientName: "Acme India",
                  projectName: "Portal",
                  fieldValues: { client_name: "Acme India", project_name: "Portal" },
                  saidYesAt: new Date(),
                  startDate: "2026-12-01",
                  portalToken: "tok",
                  portalPinHash: "hash",
                  portalEnabled: true,
                  pinFailedCount: 0,
                  pinLockedUntil: null,
                  createdBy: "user-1",
                  status: "onboarding",
                  archivedAt: null,
                  createdAt: new Date(),
                  updatedAt: new Date(),
                },
              ],
            }),
          }),
        };
      }
      if (idx === 1) {
        return {
          from: () => ({
            where: () => ({
              limit: async () => [
                {
                  id: unlockedDocRow.templateId,
                  name: "Progress Update",
                  kind: "progress_update",
                  content: {
                    type: "doc",
                    content: [
                      {
                        type: "paragraph",
                        content: [{ type: "field", attrs: { key: "client_name" } }],
                      },
                    ],
                  },
                  autoCreate: true,
                  defaultShowInPortal: false,
                  sort: 10,
                  archivedAt: null,
                  createdAt: new Date(),
                  updatedAt: new Date(),
                },
              ],
            }),
          }),
        };
      }
      if (idx === 2) {
        return {
          from: () => ({
            orderBy: async () => [
              {
                id: "f1",
                key: "client_name",
                label: "Client Name",
                type: "text",
                required: true,
                defaultValue: null,
                system: true,
                sort: 10,
                archivedAt: null,
                createdAt: new Date(),
                updatedAt: new Date(),
              },
            ],
          }),
        };
      }
      return {
        from: () => ({
          where: () => ({
            orderBy: async () => [],
          }),
        }),
      };
    });

    insertMock.mockImplementation(() => ({
      values: (vals: Record<string, unknown>) => ({
        returning: async () => [
          {
            ...unlockedDocRow,
            kind: "progress_update",
            title: vals.title,
            content: vals.content,
            showInPortal: Boolean(vals.showInPortal),
          },
        ],
      }),
    }));

    const { createDocumentFromTemplate } = await import("@/server/dal/documents");
    const created = await createDocumentFromTemplate({
      clientId: unlockedDocRow.clientId,
      templateId: unlockedDocRow.templateId!,
    });

    expect(created.title).toMatch(/^Progress update – /);
    expect(JSON.stringify(created.content)).toContain("Acme India");
  });
});
