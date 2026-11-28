// @vitest-environment node

import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPortalSessionCookieValue } from "@/lib/portal-cookie";
import * as checklistActions from "@/server/actions/checklist";
import * as clientsActions from "@/server/actions/clients";
import * as documentsActions from "@/server/actions/documents";
import * as fieldsActions from "@/server/actions/fields";
import * as portalActions from "@/server/actions/portal";
import * as settingsActions from "@/server/actions/settings";
import * as templatesActions from "@/server/actions/templates";
import * as timelineActions from "@/server/actions/timeline";

const getFounderSessionMock = vi.fn();
const cookiesMock = vi.fn();
const headersMock = vi.fn();
const selectMock = vi.fn();
const insertMock = vi.fn();
const updateMock = vi.fn();
const deleteMock = vi.fn();
const executeMock = vi.fn();
const withTransactionMock = vi.fn();

vi.mock("@/server/auth-session", () => ({
  getFounderSession: (...args: unknown[]) => getFounderSessionMock(...args),
  requireFounderSession: async () => {
    const s = await getFounderSessionMock();
    if (!s) {
      throw new Error("Unauthenticated");
    }
    return s;
  },
}));

vi.mock("next/headers", () => ({
  cookies: (...args: unknown[]) => cookiesMock(...args),
  headers: (...args: unknown[]) => headersMock(...args),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/db", () => ({
  db: {
    select: (...args: unknown[]) => selectMock(...args),
    insert: (...args: unknown[]) => insertMock(...args),
    update: (...args: unknown[]) => updateMock(...args),
    delete: (...args: unknown[]) => deleteMock(...args),
    execute: (...args: unknown[]) => executeMock(...args),
  },
  withTransaction: (...args: unknown[]) => withTransactionMock(...args),
}));

const UUID_1 = "11111111-1111-4111-8111-111111111111";
const UUID_2 = "22222222-2222-4222-8222-222222222222";
const VALID_DOC = {
  type: "doc" as const,
  content: [{ type: "paragraph", content: [{ type: "text", text: "Hello" }] }],
};

describe("T-M4-03 Security guard: every Server Action & export route fails closed without session/cookie", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getFounderSessionMock.mockResolvedValue(null);
    headersMock.mockResolvedValue(new Headers());
    cookiesMock.mockResolvedValue({ get: () => undefined });
  });

  it("rejects every founder Server Action with UNAUTHENTICATED when getFounderSession returns null", async () => {
    const founderCalls: Array<[string, () => Promise<unknown>]> = [
      // checklist.ts
      [
        "createChecklistTemplateItemAction",
        () =>
          checklistActions.createChecklistTemplateItemAction({
            section: "first_hour",
            groupLabel: "Setup",
            label: "Send welcome",
            dueOffsetMinutes: 30,
          }),
      ],
      [
        "updateChecklistTemplateItemAction",
        () =>
          checklistActions.updateChecklistTemplateItemAction({
            id: UUID_1,
            label: "Updated",
          }),
      ],
      [
        "deleteChecklistTemplateItemAction",
        () => checklistActions.deleteChecklistTemplateItemAction({ id: UUID_1 }),
      ],
      [
        "reorderChecklistTemplateItemsAction",
        () => checklistActions.reorderChecklistTemplateItemsAction({ orderedIds: [UUID_1] }),
      ],
      [
        "toggleClientChecklistItemAction",
        () => checklistActions.toggleClientChecklistItemAction({ id: UUID_1, done: true }),
      ],
      [
        "createClientChecklistItemAction",
        () =>
          checklistActions.createClientChecklistItemAction({
            clientId: UUID_1,
            section: "first_hour",
            groupLabel: "Setup",
            label: "Call client",
          }),
      ],
      [
        "updateClientChecklistItemAction",
        () => checklistActions.updateClientChecklistItemAction({ id: UUID_1, label: "Updated" }),
      ],
      [
        "deleteClientChecklistItemAction",
        () => checklistActions.deleteClientChecklistItemAction({ id: UUID_1 }),
      ],

      // clients.ts
      [
        "createClientAction",
        () =>
          clientsActions.createClientAction({
            clientName: "Acme India",
            projectName: "Portal",
            saidYesAt: "2026-12-01T10:00",
            startDate: "2026-12-02",
            fieldValues: {},
          }),
      ],
      [
        "updateClientFieldsAction",
        () =>
          clientsActions.updateClientFieldsAction({
            id: UUID_1,
            clientName: "Acme India",
            projectName: "Portal",
            saidYesAt: "2026-12-01T10:00",
            startDate: "2026-12-02",
            fieldValues: {},
            refillMissingMarkers: false,
          }),
      ],
      ["refillClientMarkersAction", () => clientsActions.refillClientMarkersAction({ id: UUID_1 })],
      [
        "updateClientStatusAction",
        () => clientsActions.updateClientStatusAction({ id: UUID_1, status: "active" }),
      ],
      [
        "deleteClientAction",
        () => clientsActions.deleteClientAction({ id: UUID_1, confirmName: "Acme India" }),
      ],
      [
        "toggleClientPortalAction",
        () => clientsActions.toggleClientPortalAction({ id: UUID_1, enabled: false }),
      ],
      [
        "resetClientPortalPinAction",
        () => clientsActions.resetClientPortalPinAction({ id: UUID_1 }),
      ],

      // documents.ts
      [
        "createDocumentFromTemplateAction",
        () =>
          documentsActions.createDocumentFromTemplateAction({
            clientId: UUID_1,
            templateId: UUID_2,
          }),
      ],
      [
        "updateClientDocumentAction",
        () => documentsActions.updateClientDocumentAction({ id: UUID_1, title: "Updated" }),
      ],
      [
        "toggleDocumentPortalVisibilityAction",
        () =>
          documentsActions.toggleDocumentPortalVisibilityAction({
            id: UUID_1,
            showInPortal: true,
          }),
      ],
      [
        "deleteClientDocumentAction",
        () => documentsActions.deleteClientDocumentAction({ id: UUID_1 }),
      ],
      [
        "recordDocumentTextExportAction",
        () => documentsActions.recordDocumentTextExportAction({ id: UUID_1, format: "text" }),
      ],

      // fields.ts
      [
        "createFieldAction",
        () =>
          fieldsActions.createFieldAction({
            key: "gst_number",
            label: "GST Number",
            type: "text",
            required: false,
            defaultValue: null,
          }),
      ],
      [
        "updateFieldAction",
        () => fieldsActions.updateFieldAction({ id: UUID_1, label: "GST No." }),
      ],
      [
        "archiveFieldAction",
        () => fieldsActions.archiveFieldAction({ id: UUID_1, archived: true }),
      ],
      ["reorderFieldsAction", () => fieldsActions.reorderFieldsAction({ orderedIds: [UUID_1] })],

      // settings.ts
      [
        "updateSettingsAction",
        () =>
          settingsActions.updateSettingsAction({
            companyName: "Studio Craft",
            brandColor: "#2563eb",
            contactEmail: null,
            contactPhone: null,
            address: null,
            defaultBookingUrl: null,
          }),
      ],

      // templates.ts
      [
        "createTemplateAction",
        () =>
          templatesActions.createTemplateAction({
            name: "Welcome",
            kind: "welcome",
            content: VALID_DOC,
            autoCreate: true,
            defaultShowInPortal: true,
          }),
      ],
      [
        "updateTemplateAction",
        () => templatesActions.updateTemplateAction({ id: UUID_1, name: "Welcome v2" }),
      ],
      ["duplicateTemplateAction", () => templatesActions.duplicateTemplateAction({ id: UUID_1 })],
      [
        "archiveTemplateAction",
        () => templatesActions.archiveTemplateAction({ id: UUID_1, archived: true }),
      ],
      [
        "reorderTemplatesAction",
        () => templatesActions.reorderTemplatesAction({ orderedIds: [UUID_1] }),
      ],

      // timeline.ts
      [
        "createTimelineTemplateItemAction",
        () => timelineActions.createTimelineTemplateItemAction({ label: "Kickoff", dayOffset: 0 }),
      ],
      [
        "updateTimelineTemplateItemAction",
        () => timelineActions.updateTimelineTemplateItemAction({ id: UUID_1, label: "Kickoff 2" }),
      ],
      [
        "deleteTimelineTemplateItemAction",
        () => timelineActions.deleteTimelineTemplateItemAction({ id: UUID_1 }),
      ],
      [
        "reorderTimelineTemplateItemsAction",
        () => timelineActions.reorderTimelineTemplateItemsAction({ orderedIds: [UUID_1] }),
      ],
      [
        "createClientTimelineItemAction",
        () =>
          timelineActions.createClientTimelineItemAction({
            clientId: UUID_1,
            label: "Delivery",
            date: "2026-12-10",
          }),
      ],
      [
        "updateClientTimelineItemAction",
        () =>
          timelineActions.updateClientTimelineItemAction({
            id: UUID_1,
            label: "Delivery 2",
            date: "2026-12-12",
          }),
      ],
      [
        "deleteClientTimelineItemAction",
        () => timelineActions.deleteClientTimelineItemAction({ id: UUID_1 }),
      ],
      [
        "recalculateClientTimelineAction",
        () => timelineActions.recalculateClientTimelineAction({ clientId: UUID_1 }),
      ],
    ];

    // Verify zero exported founder actions are missing from this exhaustive list
    const allFounderModules = [
      checklistActions,
      clientsActions,
      documentsActions,
      fieldsActions,
      settingsActions,
      templatesActions,
      timelineActions,
    ];
    const totalExports = allFounderModules.reduce(
      (sum, mod) => sum + Object.keys(mod).filter((k) => k.endsWith("Action")).length,
      0,
    );
    expect(founderCalls).toHaveLength(totalExports);

    for (const [name, invoke] of founderCalls) {
      const result = (await invoke()) as { ok: boolean; error?: { code: string } };
      expect(result.ok, `${name} should reject`).toBe(false);
      expect(result.error?.code, `${name} code`).toBe("UNAUTHENTICATED");
    }

    expect(insertMock).not.toHaveBeenCalled();
    expect(updateMock).not.toHaveBeenCalled();
    expect(deleteMock).not.toHaveBeenCalled();
    expect(withTransactionMock).not.toHaveBeenCalled();
  });

  it("rejects acceptPortalAgreementAction without valid portal session cookie or with another client's cookie", async () => {
    let gateSelectCall = 0;
    selectMock.mockImplementation(() => ({
      from: () => ({
        where: () => ({
          limit: async () => [
            {
              id: UUID_1,
              portalToken: "tok_client_a_123456",
              portalEnabled: true,
              archivedAt: null,
              pinLockedUntil: null,
              projectName: "Client A Portal",
            },
          ],
        }),
        limit: async () => {
          gateSelectCall++;
          return [
            {
              id: gateSelectCall,
              companyName: "Studio Craft",
              logoDataUrl: null,
              brandColor: "#2563eb",
              contactEmail: null,
              contactPhone: null,
              address: null,
              defaultBookingUrl: null,
              createdAt: new Date("2026-12-01T10:00:00.000Z"),
              updatedAt: new Date("2026-12-01T10:00:00.000Z"),
            },
          ];
        },
      }),
    }));

    // Missing cookie -> UNAUTHENTICATED
    const missingCookieRes = await portalActions.acceptPortalAgreementAction({
      token: "tok_client_a_123456",
      documentId: UUID_2,
      typedName: "Riya Sharma",
      agreed: true,
      expectedUpdatedAt: "2026-12-01T10:00:00.000Z",
    });
    expect(missingCookieRes.ok).toBe(false);
    if (!missingCookieRes.ok) {
      expect(missingCookieRes.error.code).toBe("UNAUTHENTICATED");
    }

    // Wrong client cookie -> UNAUTHENTICATED
    const clientBCookie = createPortalSessionCookieValue(UUID_2, "tok_client_b_123456");
    cookiesMock.mockResolvedValue({
      get: () => ({ value: clientBCookie }),
    });
    const wrongCookieRes = await portalActions.acceptPortalAgreementAction({
      token: "tok_client_a_123456",
      documentId: UUID_2,
      typedName: "Riya Sharma",
      agreed: true,
      expectedUpdatedAt: "2026-12-01T10:00:00.000Z",
    });
    expect(wrongCookieRes.ok).toBe(false);
    if (!wrongCookieRes.ok) {
      expect(wrongCookieRes.error.code).toBe("UNAUTHENTICATED");
    }
    expect(withTransactionMock).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated requests to founder & portal export routes with HTTP 401", async () => {
    const { GET: getFounderPdf } = await import("@/app/api/documents/[id]/pdf/route");
    const { GET: getFounderDocx } = await import("@/app/api/documents/[id]/docx/route");
    const { GET: getPortalPdf } = await import("@/app/p/[token]/documents/[docId]/pdf/route");

    const pdfRes = await getFounderPdf(new NextRequest("http://localhost/api/documents/1/pdf"), {
      params: Promise.resolve({ id: UUID_1 }),
    });
    expect(pdfRes.status).toBe(401);

    const docxRes = await getFounderDocx(new NextRequest("http://localhost/api/documents/1/docx"), {
      params: Promise.resolve({ id: UUID_1 }),
    });
    expect(docxRes.status).toBe(401);

    selectMock.mockReturnValue({
      from: () => ({
        where: () => ({
          limit: async () => [
            {
              id: UUID_1,
              portalToken: "tok_client_a_123456",
              portalEnabled: true,
              archivedAt: null,
              pinLockedUntil: null,
              projectName: "Client A Portal",
            },
          ],
        }),
        limit: async () => [],
      }),
    });
    cookiesMock.mockResolvedValue({
      get: () => undefined,
    });

    const portalPdfRes = await getPortalPdf(
      new NextRequest("http://localhost/p/tok_client_a_123456/documents/2/pdf"),
      { params: Promise.resolve({ token: "tok_client_a_123456", docId: UUID_2 }) },
    );
    expect(portalPdfRes.status).toBe(401);
  });
});
