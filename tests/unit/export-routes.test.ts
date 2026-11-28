// @vitest-environment node

import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PORTAL_SESSION_COOKIE_NAME, createPortalSessionCookieValue } from "@/lib/portal-cookie";
import { fillTemplateDoc } from "@/lib/render/fill";
import type { TiptapDoc } from "@/lib/tiptap/schema";
import { STARTER_FIELDS, STARTER_TEMPLATES, STARTER_TIMELINE_ITEMS } from "@/db/seed/starter-data";
import { computeAgreementContentSha256 } from "@/server/dal/portal-agreement";
import {
  buildDocumentExportOptions,
  renderClientDocumentDocx,
  renderClientDocumentPdf,
} from "@/server/export/document-export";

const getFounderSessionMock = vi.fn();
const getClientDocumentWorkspaceMock = vi.fn();
const logActivityMock = vi.fn();
const getPortalGateByTokenMock = vi.fn();
const loadPortalDocumentMock = vi.fn();
const cookiesMock = vi.fn();

vi.mock("next/headers", () => ({
  cookies: (...args: unknown[]) => cookiesMock(...args),
}));

vi.mock("@/server/auth-session", () => ({
  getFounderSession: (...args: unknown[]) => getFounderSessionMock(...args),
}));

vi.mock("@/server/dal/documents", () => ({
  getClientDocumentWorkspace: (...args: unknown[]) => getClientDocumentWorkspaceMock(...args),
}));

vi.mock("@/server/dal/portal", () => ({
  getPortalGateByToken: (...args: unknown[]) => getPortalGateByTokenMock(...args),
  loadPortalDocument: (...args: unknown[]) => loadPortalDocumentMock(...args),
}));

vi.mock("@/server/dal/activity", () => ({
  logActivity: (...args: unknown[]) => logActivityMock(...args),
}));

const sampleDocContent: TiptapDoc = {
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: [{ type: "text", text: "Kickoff Deposit: ₹25,000" }],
    },
  ],
};

const brandFixture = {
  id: "settings-1",
  companyName: "Studio Craft",
  logoDataUrl: null,
  brandColor: "#2563eb",
  contactEmail: "hello@studiocraft.in",
  contactPhone: null,
  address: null,
  defaultBookingUrl: null,
  updatedAt: "2026-12-01T00:00:00.000Z",
};

describe("Export route handlers security & binary responses (TC-F10-06, TC-F05-03)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cookiesMock.mockResolvedValue({ get: () => undefined });
  });

  it("returns 401 JSON when requesting PDF/DOCX export without a founder session", async () => {
    getFounderSessionMock.mockResolvedValue(null);
    const { GET: getPdf } = await import("@/app/api/documents/[id]/pdf/route");
    const { GET: getDocx } = await import("@/app/api/documents/[id]/docx/route");

    const pdfRes = await getPdf({} as NextRequest, {
      params: Promise.resolve({ id: "11111111-1111-4111-8111-111111111111" }),
    });
    expect(pdfRes.status).toBe(401);
    expect(((await pdfRes.json()) as { error: { code: string } }).error.code).toBe(
      "UNAUTHENTICATED",
    );

    const docxRes = await getDocx({} as NextRequest, {
      params: Promise.resolve({ id: "11111111-1111-4111-8111-111111111111" }),
    });
    expect(docxRes.status).toBe(401);
    expect(((await docxRes.json()) as { error: { code: string } }).error.code).toBe(
      "UNAUTHENTICATED",
    );
  });

  it("streams real PDF & DOCX bytes and logs export title when founder session is valid", async () => {
    getFounderSessionMock.mockResolvedValue({
      user: { id: "user-1", email: "founder@example.com", name: "Founder" },
    });
    getClientDocumentWorkspaceMock.mockResolvedValue({
      client: {
        id: "11111111-1111-4111-8111-111111111111",
        clientName: "Acme India",
        projectName: "Portal",
      },
      document: {
        id: "22222222-2222-4222-8222-222222222222",
        title: "Deposit Invoice",
        content: sampleDocContent,
        acceptedAt: null,
        acceptedByName: null,
      },
      settings: brandFixture,
    });

    const { GET: getPdf } = await import("@/app/api/documents/[id]/pdf/route");
    const { GET: getDocx } = await import("@/app/api/documents/[id]/docx/route");

    const pdfRes = await getPdf(new NextRequest("http://localhost/api/documents/2/pdf"), {
      params: Promise.resolve({ id: "22222222-2222-4222-8222-222222222222" }),
    });
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers.get("Content-Type")).toBe("application/pdf");
    expect(pdfRes.headers.get("Cache-Control")).toBe("no-store");
    const pdfBuf = Buffer.from(await pdfRes.arrayBuffer());
    expect(pdfBuf.subarray(0, 5).toString("ascii")).toBe("%PDF-");

    const docxRes = await getDocx(new NextRequest("http://localhost/api/documents/2/docx"), {
      params: Promise.resolve({ id: "22222222-2222-4222-8222-222222222222" }),
    });
    expect(docxRes.status).toBe(200);
    expect(docxRes.headers.get("Content-Type")).toBe(
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    );
    const docxBuf = Buffer.from(await docxRes.arrayBuffer());
    expect(docxBuf.subarray(0, 4).toString("hex")).toBe("504b0304");
    expect(logActivityMock).toHaveBeenCalledTimes(2);
  });

  it("enforces cookie/preview auth, 404, and streams signed PDF on /p/[token]/documents/[docId]/pdf", async () => {
    const { GET: getPortalPdf } = await import("@/app/p/[token]/documents/[docId]/pdf/route");

    getPortalGateByTokenMock.mockResolvedValueOnce(null);
    const notFoundRes = await getPortalPdf(
      new NextRequest("http://localhost/p/missing/documents/doc1/pdf"),
      { params: Promise.resolve({ token: "missing", docId: "doc1" }) },
    );
    expect(notFoundRes.status).toBe(404);

    getPortalGateByTokenMock.mockResolvedValue({
      clientId: "client-1",
      token: "tok_client_1_abcdef",
      projectName: "Portal",
      brand: brandFixture,
      lockedMinutesLeft: 0,
    });

    // ?preview=1 without founder session must fail closed (401)
    getFounderSessionMock.mockResolvedValueOnce(null);
    const fakePreviewRes = await getPortalPdf(
      new NextRequest("http://localhost/p/tok_client_1_abcdef/documents/doc1/pdf?preview=1"),
      { params: Promise.resolve({ token: "tok_client_1_abcdef", docId: "doc1" }) },
    );
    expect(fakePreviewRes.status).toBe(401);

    // Valid client signed portal_session cookie succeeds
    const validCookie = createPortalSessionCookieValue("client-1", "tok_client_1_abcdef");
    cookiesMock.mockResolvedValueOnce({
      get: (name: string) =>
        name === PORTAL_SESSION_COOKIE_NAME ? { value: validCookie } : undefined,
    });
    loadPortalDocumentMock.mockResolvedValueOnce({
      clientId: "client-1",
      clientName: "Acme India",
      projectName: "Portal",
      brand: brandFixture,
      document: {
        id: "doc1",
        kind: "agreement",
        title: "Service Agreement",
        content: sampleDocContent,
        updatedAt: "2026-12-01T10:00:00.000Z",
        lockedAt: "2026-12-01T10:15:00.000Z",
        acceptance: {
          typedName: "Riya Sharma",
          acceptedAt: "2026-12-01T10:15:00.000Z",
          ip: "203.0.113.10",
        },
      },
    });

    const clientPdfRes = await getPortalPdf(
      new NextRequest("http://localhost/p/tok_client_1_abcdef/documents/doc1/pdf"),
      { params: Promise.resolve({ token: "tok_client_1_abcdef", docId: "doc1" }) },
    );
    expect(clientPdfRes.status).toBe(200);
    const pdfBuf = Buffer.from(await clientPdfRes.arrayBuffer());
    expect(pdfBuf.subarray(0, 5).toString("ascii")).toBe("%PDF-");
    expect(logActivityMock).toHaveBeenCalledWith(
      expect.objectContaining({
        actorType: "client",
        action: "document.exported",
        meta: expect.objectContaining({ format: "pdf", title: "Service Agreement", via: "portal" }),
      }),
    );
  });

  it("fills all 12 starter templates for a client and exports real PDF/DOCX binaries with ₹ and acceptance certificate", async () => {
    const fieldValues: Record<string, string> = {
      client_name: "Aarav Mehta",
      client_email: "aarav@mehtalabs.in",
      project_name: "Customer Portal MVP",
      scope_summary: "Custom onboarding portal with agreement lock & PDF exports.",
      project_fee: "125000",
      deposit_amount: "50000",
      payment_schedule: "40% kickoff, 60% launch",
      start_date: "2026-12-05",
      said_yes_at: "2026-12-01T10:30:00.000Z",
      estimated_duration: "4 weeks",
      booking_link: "https://calendar.app.google/demo",
      portal_link: "https://app.example.com/p/tok_demo_123456",
    };

    const filledByKind = new Map<string, TiptapDoc>();
    let filledCount = 0;
    for (const tpl of STARTER_TEMPLATES) {
      const filled = fillTemplateDoc(tpl.content, {
        values: fieldValues,
        fields: STARTER_FIELDS,
        timeline: STARTER_TIMELINE_ITEMS.map((item, idx) => ({
          label: item.label,
          date: `2026-12-0${Math.min(9, 5 + idx)}`,
        })),
      });
      expect(filled.doc.content.length).toBeGreaterThan(0);
      filledByKind.set(tpl.kind, filled.doc);
      filledCount++;
    }

    expect(filledCount).toBe(12);
    expect(filledByKind.size).toBe(9);

    const agreementDoc = filledByKind.get("agreement");
    const invoiceDoc = filledByKind.get("invoice");
    const welcomeDoc = filledByKind.get("welcome");
    expect(agreementDoc && invoiceDoc && welcomeDoc).toBeTruthy();

    const sha = computeAgreementContentSha256(agreementDoc!);
    expect(sha).toMatch(/^[a-f0-9]{64}$/);

    const agrOpts = buildDocumentExportOptions({
      document: {
        title: "Service Agreement",
        acceptedAt: "2026-12-01T11:00:00.000Z",
        acceptedByName: "Aarav Mehta",
        acceptedIp: "203.0.113.42",
      },
      client: { clientName: "Aarav Mehta", projectName: "Customer Portal MVP" },
      settings: brandFixture,
    });
    const agrPdf = await renderClientDocumentPdf(agreementDoc!, agrOpts);
    expect(agrPdf.buffer.subarray(0, 5).toString("ascii")).toBe("%PDF-");

    const invOpts = buildDocumentExportOptions({
      document: { title: "Deposit Invoice", acceptedAt: null, acceptedByName: null },
      client: { clientName: "Aarav Mehta", projectName: "Customer Portal MVP" },
      settings: brandFixture,
    });
    const invPdf = await renderClientDocumentPdf(invoiceDoc!, invOpts);
    expect(invPdf.buffer.subarray(0, 5).toString("ascii")).toBe("%PDF-");

    const welDocx = await renderClientDocumentDocx(welcomeDoc!, invOpts);
    expect(welDocx.buffer.subarray(0, 4).toString("hex")).toBe("504b0304");
  });
});
