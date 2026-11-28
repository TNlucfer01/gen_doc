// @vitest-environment node

import { createHash } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { acceptAgreementSchema } from "@/lib/portal";
import { toPdfMakeDefinition } from "@/lib/render/to-pdfmake";
import type { TiptapDoc } from "@/lib/tiptap/schema";
import { DalError } from "@/server/dal/_auth";
import { normalizePortalRequestIp } from "@/server/dal/portal-agreement";
import { renderClientDocumentPdf } from "@/server/export/document-export";

const withTransactionMock = vi.fn();

vi.mock("@/db", () => ({
  db: {},
  withTransaction: (...args: unknown[]) => withTransactionMock(...args),
}));

const agreementContent: TiptapDoc = {
  type: "doc",
  content: [
    {
      type: "heading",
      attrs: { level: 1 },
      content: [{ type: "text", text: "Service Agreement" }],
    },
    {
      type: "paragraph",
      content: [{ type: "text", text: "Scope and payment terms for Acme India." }],
    },
  ],
};

const clientFixture = {
  id: "11111111-1111-4111-8111-111111111111",
  portalToken: "tok_acme_portal_12345",
  portalEnabled: true,
  archivedAt: null,
};

const agreementDocFixture = {
  id: "22222222-2222-4222-8222-222222222222",
  clientId: clientFixture.id,
  kind: "agreement" as const,
  title: "Service Agreement",
  content: agreementContent,
  showInPortal: true,
  lockedAt: null as Date | null,
  updatedAt: new Date("2026-12-01T10:00:00.000Z"),
};

function setupAcceptanceTx(options: {
  clientRow?: typeof clientFixture | null;
  docRow?: typeof agreementDocFixture | null;
  existingAcceptance?: {
    id: string;
    typedName: string;
    acceptedAt: Date;
    ip: string | null;
    contentSha256: string;
  } | null;
}) {
  const insertedAcceptances: Array<Record<string, unknown>> = [];
  const docUpdates: Array<Record<string, unknown>> = [];
  const checklistUpdates: Array<Record<string, unknown>> = [];
  const activityLogs: Array<Record<string, unknown>> = [];

  let selectCall = 0;
  let updateCall = 0;
  let insertCall = 0;

  withTransactionMock.mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) => {
    const tx = {
      select: () => ({
        from: () => ({
          where: () => ({
            limit: async () => {
              const idx = selectCall++;
              if (idx === 0) {
                return options.clientRow ? [options.clientRow] : [];
              }
              if (idx === 1) {
                return options.docRow ? [options.docRow] : [];
              }
              return options.existingAcceptance ? [options.existingAcceptance] : [];
            },
          }),
        }),
      }),
      insert: () => ({
        values: (vals: Record<string, unknown>) => {
          const idx = insertCall++;
          if (idx === 0) {
            insertedAcceptances.push(vals);
            return {
              returning: async () => [
                {
                  id: "acc-1",
                  typedName: vals.typedName,
                  acceptedAt: vals.acceptedAt,
                  ip: vals.ip,
                  contentSha256: vals.contentSha256,
                },
              ],
            };
          }
          activityLogs.push(vals);
          return Promise.resolve(undefined);
        },
      }),
      update: () => ({
        set: (vals: Record<string, unknown>) => {
          const idx = updateCall++;
          if (idx === 0) {
            docUpdates.push(vals);
            return {
              where: async () => undefined,
            };
          }
          checklistUpdates.push(vals);
          return {
            where: () => ({
              returning: async () => [{ id: "chk-agreement-1" }],
            }),
          };
        },
      }),
    };

    return callback(tx);
  });

  return { insertedAcceptances, docUpdates, checklistUpdates, activityLogs };
}

describe("Portal agreement acceptance (T-M3-06 / TC-F02-01..07)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("records acceptance, computes sha256, locks agreement, auto-ticks checklist, and logs activity (TC-F02-01)", async () => {
    const trace = setupAcceptanceTx({
      clientRow: clientFixture,
      docRow: agreementDocFixture,
      existingAcceptance: null,
    });

    const expectedHash = createHash("sha256")
      .update(JSON.stringify(agreementContent))
      .digest("hex");

    const { acceptPortalAgreement } = await import("@/server/dal/portal-agreement");
    const result = await acceptPortalAgreement({
      token: clientFixture.portalToken,
      documentId: agreementDocFixture.id,
      typedName: "Riya Sharma",
      agreed: true,
      expectedUpdatedAt: agreementDocFixture.updatedAt.toISOString(),
      ip: "203.0.113.10",
      userAgent: "PlaywrightTest/1.0",
    });

    expect(result.alreadyAccepted).toBe(false);
    expect(result.typedName).toBe("Riya Sharma");
    expect(result.contentSha256).toBe(expectedHash);
    expect(result.ip).toBe("203.0.113.10");
    expect(trace.insertedAcceptances).toHaveLength(1);
    expect(trace.docUpdates).toHaveLength(1);
    expect(trace.docUpdates[0]?.lockedAt).toBeInstanceOf(Date);
    expect(trace.checklistUpdates).toHaveLength(1);
    expect(trace.checklistUpdates[0]?.doneAt).toBeInstanceOf(Date);
    expect(trace.activityLogs[0]?.action).toBe("agreement.accepted");
  });

  it("validates typed name length and confirmation checkbox (TC-F02-02)", () => {
    expect(
      acceptAgreementSchema.safeParse({
        token: clientFixture.portalToken,
        documentId: agreementDocFixture.id,
        typedName: "A",
        agreed: true,
        expectedUpdatedAt: agreementDocFixture.updatedAt.toISOString(),
      }).success,
    ).toBe(false);

    expect(
      acceptAgreementSchema.safeParse({
        token: clientFixture.portalToken,
        documentId: agreementDocFixture.id,
        typedName: "Riya Sharma",
        agreed: false,
        expectedUpdatedAt: agreementDocFixture.updatedAt.toISOString(),
      }).success,
    ).toBe(false);
  });

  it("rejects stale agreement version with CONFLICT and prompts re-review (TC-F02-03)", async () => {
    const trace = setupAcceptanceTx({
      clientRow: clientFixture,
      docRow: {
        ...agreementDocFixture,
        updatedAt: new Date("2026-12-01T10:05:00.000Z"),
      },
      existingAcceptance: null,
    });

    const { acceptPortalAgreement } = await import("@/server/dal/portal-agreement");
    await expect(
      acceptPortalAgreement({
        token: clientFixture.portalToken,
        documentId: agreementDocFixture.id,
        typedName: "Riya Sharma",
        agreed: true,
        expectedUpdatedAt: "2026-12-01T10:00:00.000Z",
        ip: null,
        userAgent: null,
      }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    expect(trace.insertedAcceptances).toHaveLength(0);
  });

  it("returns idempotently when already accepted (TC-F02-04)", async () => {
    const trace = setupAcceptanceTx({
      clientRow: clientFixture,
      docRow: {
        ...agreementDocFixture,
        lockedAt: new Date("2026-12-01T10:10:00.000Z"),
      },
      existingAcceptance: {
        id: "acc-1",
        typedName: "Riya Sharma",
        acceptedAt: new Date("2026-12-01T10:10:00.000Z"),
        ip: "203.0.113.10",
        contentSha256: "abc123",
      },
    });

    const { acceptPortalAgreement } = await import("@/server/dal/portal-agreement");
    const result = await acceptPortalAgreement({
      token: clientFixture.portalToken,
      documentId: agreementDocFixture.id,
      typedName: "Riya Sharma",
      agreed: true,
      expectedUpdatedAt: agreementDocFixture.updatedAt.toISOString(),
      ip: "203.0.113.10",
      userAgent: null,
    });

    expect(result.alreadyAccepted).toBe(true);
    expect(result.typedName).toBe("Riya Sharma");
    expect(trace.insertedAcceptances).toHaveLength(0);
  });

  it("refuses hidden documents and non-agreement documents (TC-F02-05, TC-F02-06)", async () => {
    setupAcceptanceTx({
      clientRow: clientFixture,
      docRow: { ...agreementDocFixture, showInPortal: false },
      existingAcceptance: null,
    });

    const { acceptPortalAgreement } = await import("@/server/dal/portal-agreement");
    await expect(
      acceptPortalAgreement({
        token: clientFixture.portalToken,
        documentId: agreementDocFixture.id,
        typedName: "Riya Sharma",
        agreed: true,
        expectedUpdatedAt: agreementDocFixture.updatedAt.toISOString(),
        ip: null,
        userAgent: null,
      }),
    ).rejects.toThrowError(DalError);

    setupAcceptanceTx({
      clientRow: clientFixture,
      docRow: {
        ...agreementDocFixture,
        kind: "welcome" as unknown as "agreement",
      },
      existingAcceptance: null,
    });

    await expect(
      acceptPortalAgreement({
        token: clientFixture.portalToken,
        documentId: agreementDocFixture.id,
        typedName: "Riya Sharma",
        agreed: true,
        expectedUpdatedAt: agreementDocFixture.updatedAt.toISOString(),
        ip: null,
        userAgent: null,
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("normalizes Netlify/proxy IP headers safely and embeds acceptance block in exported PDF (TC-F02-07)", async () => {
    expect(normalizePortalRequestIp("203.0.113.10, 10.0.0.1")).toBe("203.0.113.10");
    expect(normalizePortalRequestIp("198.51.100.2:44312")).toBe("198.51.100.2");
    expect(normalizePortalRequestIp("[2001:db8::1]:8443")).toBe("2001:db8::1");
    expect(normalizePortalRequestIp("not-an-ip")).toBeNull();

    const exportOptions = {
      title: "Service Agreement",
      clientName: "Acme India",
      projectName: "Customer Portal",
      brand: {
        companyName: "Studio Craft",
        logoDataUrl: null,
        brandColor: "#2563eb",
        contactEmail: "hello@studiocraft.in",
        contactPhone: null,
        address: null,
      },
      acceptance: {
        typedName: "Riya Sharma",
        acceptedAtIso: "2026-12-01T10:10:00.000Z",
        ip: "203.0.113.10",
      },
    };

    const def = toPdfMakeDefinition(agreementContent, exportOptions);
    const serialized = JSON.stringify(def.content);
    expect(serialized).toContain("Riya Sharma");
    expect(serialized).toContain("203.0.113.10");

    const pdf = await renderClientDocumentPdf(agreementContent, exportOptions);
    expect(pdf.buffer.subarray(0, 5).toString("ascii")).toBe("%PDF-");
  });
});
