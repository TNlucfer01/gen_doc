import { beforeEach, describe, expect, it, vi } from "vitest";
import { validateDynamicClientFields } from "@/lib/clients";
import type { FieldDefinitionDto } from "@/server/dal/dto";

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

const activeFields: FieldDefinitionDto[] = [
  {
    id: "f-client",
    key: "client_name",
    label: "Client Name",
    type: "text",
    required: true,
    defaultValue: null,
    system: true,
    sort: 10,
    archivedAt: null,
  },
  {
    id: "f-scope",
    key: "scope",
    label: "Scope of Work",
    type: "long_text",
    required: true,
    defaultValue: null,
    system: false,
    sort: 20,
    archivedAt: null,
  },
  {
    id: "f-deposit",
    key: "deposit_amount",
    label: "Deposit Amount",
    type: "currency_inr",
    required: false,
    defaultValue: null,
    system: false,
    sort: 30,
    archivedAt: null,
  },
  {
    id: "f-booking",
    key: "booking_link",
    label: "Booking Link",
    type: "url",
    required: false,
    defaultValue: null,
    system: false,
    sort: 40,
    archivedAt: null,
  },
];

describe("clients.create validation & transaction guarantees (TC-F01-01..04, TC-F01-07)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks missing required custom field and invalid URL / INR input (TC-F01-04)", () => {
    const missingRequired = validateDynamicClientFields(
      { scope: "  ", deposit_amount: "not-a-number", booking_link: "javascript:alert(1)" },
      activeFields,
    );

    expect(missingRequired.ok).toBe(false);
    if (!missingRequired.ok) {
      expect(missingRequired.fieldErrors.scope).toBeDefined();
      expect(missingRequired.fieldErrors.deposit_amount).toBeDefined();
      expect(missingRequired.fieldErrors.booking_link).toBeDefined();
    }
  });

  it("creates client, timeline, documents with markers, checklist, and returns PIN once without exposing hash (TC-F01-01..03)", async () => {
    requireSessionMock.mockResolvedValue({
      user: { id: "user-1", email: "founder@example.com", name: "Founder" },
    });

    const selectResults = [
      // active fields
      activeFields.map((f) => ({ ...f, archivedAt: null })),
      // auto-create templates
      [
        {
          id: "tpl-welcome",
          name: "Welcome Document",
          kind: "welcome",
          autoCreate: true,
          defaultShowInPortal: true,
          sort: 10,
          archivedAt: null,
          content: {
            type: "doc",
            content: [
              {
                type: "paragraph",
                content: [
                  { type: "text", text: "Hi " },
                  { type: "field", attrs: { key: "client_name" } },
                  { type: "text", text: " · Deposit: " },
                  { type: "field", attrs: { key: "deposit_amount" } },
                  { type: "text", text: " · Book: " },
                  { type: "field", attrs: { key: "booking_link" } },
                ],
              },
              {
                type: "paragraph",
                content: [{ type: "field", attrs: { key: "timeline" } }],
              },
            ],
          },
        },
      ],
      // checklist template items
      [
        {
          id: "chk-1",
          section: "first_hour",
          groupLabel: "2. Welcome document sent",
          label: "Send it",
          dueOffsetMinutes: 60,
          templateId: "tpl-welcome",
          sort: 10,
        },
      ],
      // timeline template items
      [{ id: "tl-1", label: "Kickoff", dayOffset: 0, sort: 10 }],
      // settings
      [{ id: "set-1", defaultBookingUrl: null }],
    ];

    let selectIndex = 0;
    selectMock.mockImplementation(() => ({
      from: () => ({
        where: () => ({
          orderBy: async () => selectResults[selectIndex++] ?? [],
        }),
        orderBy: async () => selectResults[selectIndex++] ?? [],
        limit: async () => selectResults[selectIndex++] ?? [],
      }),
    }));

    const insertedRecords: { table: string; values: unknown }[] = [];

    withTransactionMock.mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) => {
      const tx = {
        insert: vi.fn(() => ({
          values: vi.fn((vals: unknown) => {
            insertedRecords.push({ table: "insert", values: vals });
            const returnObj = {
              returning: vi.fn(async () => {
                if (!Array.isArray(vals) && (vals as Record<string, unknown>).portalPinHash) {
                  return [
                    {
                      id: "client-uuid-1",
                      status: "onboarding",
                      saidYesAt: new Date("2026-12-01T10:00:00.000Z"),
                      startDate: "2026-12-01",
                      fieldValues: (vals as Record<string, unknown>).fieldValues,
                      clientName: "Acme Corp",
                      projectName: "Portal App",
                      portalToken: (vals as Record<string, unknown>).portalToken,
                      portalPinHash: (vals as Record<string, unknown>).portalPinHash,
                      portalEnabled: true,
                      pinFailedCount: 0,
                      pinLockedUntil: null,
                      createdBy: "user-1",
                      archivedAt: null,
                      createdAt: new Date("2026-12-01T10:00:00.000Z"),
                      updatedAt: new Date("2026-12-01T10:00:00.000Z"),
                    },
                  ];
                }
                return [{ id: "doc-uuid-1" }];
              }),
            };
            return returnObj;
          }),
        })),
      };
      return callback(tx);
    });

    const { createClient } = await import("@/server/dal/clients");
    const result = await createClient(
      {
        clientName: "Acme Corp",
        projectName: "Portal App",
        saidYesAt: "2026-12-01T15:30",
        startDate: "2026-12-01",
        fieldValues: {
          scope: "Build MVP",
          deposit_amount: "",
          booking_link: "",
        },
      },
      "https://app.example.com",
    );

    expect(result.plainPin).toMatch(/^\d{6}$/);
    expect(result.portalUrl).toBe(`https://app.example.com/p/${result.client.portalToken}`);
    expect(result.generatedDocumentsCount).toBe(1);
    expect("portalPinHash" in result.client).toBe(false);

    // Document snapshot preserves missing marker [Deposit Amount] and expands timeline
    const docInsert = insertedRecords[2]?.values as Record<string, unknown>;
    const docSerialized = JSON.stringify(docInsert.content);
    expect(docSerialized).toContain("[Deposit Amount]");
    expect(docSerialized).toContain("Kickoff – 01 Dec 2026");
  });

  it("propagates transaction failure cleanly with zero silent catch (TC-F01-07)", async () => {
    requireSessionMock.mockResolvedValue({
      user: { id: "user-1", email: "founder@example.com", name: "Founder" },
    });

    const selectResults = [activeFields.map((f) => ({ ...f, archivedAt: null })), [], [], [], []];
    let selectIndex = 0;
    selectMock.mockImplementation(() => ({
      from: () => ({
        where: () => ({
          orderBy: async () => selectResults[selectIndex++] ?? [],
        }),
        orderBy: async () => selectResults[selectIndex++] ?? [],
        limit: async () => selectResults[selectIndex++] ?? [],
      }),
    }));

    withTransactionMock.mockRejectedValue(new Error("Simulated DB rollback error"));

    const { createClient } = await import("@/server/dal/clients");
    await expect(
      createClient(
        {
          clientName: "Acme Corp",
          projectName: "Portal App",
          saidYesAt: "2026-12-01T15:30",
          startDate: "2026-12-01",
          fieldValues: { scope: "Build MVP" },
        },
        "https://app.example.com",
      ),
    ).rejects.toThrow("Simulated DB rollback error");
  });
});
