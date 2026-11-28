import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ClientWorkspaceLoading from "@/app/(app)/clients/[id]/loading";
import DashboardLoading from "@/app/(app)/loading";
import { PORTAL_SESSION_COOKIE_NAME, createPortalSessionCookieValue } from "@/lib/portal-cookie";
import type { FieldDefinitionDto } from "@/server/dal/dto";

const notFoundError = new Error("NEXT_NOT_FOUND");
const notFoundMock = vi.fn(() => {
  throw notFoundError;
});
const cookiesMock = vi.fn();
const getFounderSessionMock = vi.fn();
const requireFounderSessionMock = vi.fn();
const getPortalGateByTokenMock = vi.fn();
const loadPortalWorkspaceMock = vi.fn();
const loadPortalDocumentMock = vi.fn();
const listFieldsMock = vi.fn();
const getSettingsMock = vi.fn();
const getClientByIdMock = vi.fn();
const listDashboardClientsMock = vi.fn();

vi.mock("next/navigation", () => ({
  notFound: () => notFoundMock(),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/",
}));

vi.mock("next/headers", () => ({
  cookies: (...args: unknown[]) => cookiesMock(...args),
}));

vi.mock("@/server/auth-session", () => ({
  getFounderSession: (...args: unknown[]) => getFounderSessionMock(...args),
  requireFounderSession: (...args: unknown[]) => requireFounderSessionMock(...args),
}));

vi.mock("@/server/dal/portal", () => ({
  getPortalGateByToken: (...args: unknown[]) => getPortalGateByTokenMock(...args),
  loadPortalWorkspace: (...args: unknown[]) => loadPortalWorkspaceMock(...args),
  loadPortalDocument: (...args: unknown[]) => loadPortalDocumentMock(...args),
}));

vi.mock("@/server/dal/fields", () => ({
  listFields: (...args: unknown[]) => listFieldsMock(...args),
}));

vi.mock("@/server/dal/settings", () => ({
  getSettings: (...args: unknown[]) => getSettingsMock(...args),
}));

vi.mock("@/server/dal/clients", () => ({
  getClientById: (...args: unknown[]) => getClientByIdMock(...args),
}));

vi.mock("@/server/dal/dashboard", () => ({
  listDashboardClients: (...args: unknown[]) => listDashboardClientsMock(...args),
}));

const brandFixture = {
  id: "s1",
  companyName: "Studio Craft",
  logoDataUrl: null,
  brandColor: "#2563eb",
  contactEmail: "hello@studiocraft.in",
  contactPhone: null,
  address: null,
  defaultBookingUrl: null,
  updatedAt: "2026-12-01T00:00:00.000Z",
};

describe("Drizzle SQL migrations, portal RSC gating, & founder pages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cookiesMock.mockResolvedValue({ get: () => undefined });
    getFounderSessionMock.mockResolvedValue(null);
    requireFounderSessionMock.mockResolvedValue({
      user: { id: "u1", email: "founder@example.com", name: "Founder" },
    });
  });

  it("contains every required table, marker column, unique lock index, and overdue open index across Drizzle SQL migrations", () => {
    const drizzleDir = path.join(process.cwd(), "drizzle");
    const journal = JSON.parse(
      readFileSync(path.join(drizzleDir, "meta", "_journal.json"), "utf8"),
    ) as { entries: Array<{ idx: number; tag: string }> };

    expect(journal.entries.map((e) => e.idx)).toEqual([0, 1, 2]);

    const combinedSql = journal.entries
      .map((e) => readFileSync(path.join(drizzleDir, `${e.tag}.sql`), "utf8"))
      .join("\n");

    for (const tableName of [
      "user",
      "session",
      "account",
      "verification",
      "settings",
      "field_definition",
      "template",
      "checklist_template_item",
      "timeline_template_item",
      "client",
      "client_document",
      "client_checklist_item",
      "client_timeline_item",
      "agreement_acceptance",
      "activity_log",
    ]) {
      expect(combinedSql).toContain(`CREATE TABLE "${tableName}"`);
    }

    expect(combinedSql).toContain('ADD COLUMN "marker" text');
    expect(combinedSql).toContain("agreement_acceptance_client_document_id_unique");
    expect(combinedSql).toContain("client_checklist_item_due_open_idx");
  });

  it("gates PortalPage & PortalDocumentPage across 404, PIN screen, signed cookie, preview, and AgreementAcceptForm", async () => {
    const { default: PortalPage } = await import("@/app/p/[token]/page");
    const { default: PortalDocumentPage } = await import("@/app/p/[token]/documents/[docId]/page");

    // 1. Unknown/disabled token triggers generic notFound()
    getPortalGateByTokenMock.mockResolvedValueOnce(null);
    await expect(
      PortalPage({
        params: Promise.resolve({ token: "missing-tok-123" }),
        searchParams: Promise.resolve({}),
      }),
    ).rejects.toBe(notFoundError);

    // 2. Valid token without cookie renders PortalPinScreen with remaining lock minutes
    getPortalGateByTokenMock.mockResolvedValue({
      clientId: "c1",
      token: "tok-valid-123456",
      projectName: "Portal MVP",
      brand: brandFixture,
      pinLockedMinutesLeft: 9,
    });
    const pinTree = await PortalPage({
      params: Promise.resolve({ token: "tok-valid-123456" }),
      searchParams: Promise.resolve({}),
    });
    const { unmount } = render(pinTree);
    expect(screen.getByText(/try again in 9 minutes/i)).toBeInTheDocument();
    unmount();

    // 3. Valid cookie unlocks PortalHomeView and renders AgreementAcceptForm on unaccepted agreement
    const cookieVal = createPortalSessionCookieValue("c1", "tok-valid-123456");
    cookiesMock.mockResolvedValue({
      get: (name: string) =>
        name === PORTAL_SESSION_COOKIE_NAME ? { value: cookieVal } : undefined,
    });
    loadPortalWorkspaceMock.mockResolvedValueOnce({
      clientId: "c1",
      token: "tok-valid-123456",
      clientName: "Acme India",
      projectName: "Portal MVP",
      bookingLink: null,
      brand: brandFixture,
      introDocument: null,
      pendingAgreement: null,
      acceptedAgreement: null,
      timeline: [],
      documents: [],
    });
    const homeTree = await PortalPage({
      params: Promise.resolve({ token: "tok-valid-123456" }),
      searchParams: Promise.resolve({}),
    });
    const { unmount: unmountHome } = render(homeTree);
    expect(screen.getByText("Portal MVP")).toBeInTheDocument();
    unmountHome();

    loadPortalDocumentMock.mockResolvedValueOnce({
      clientId: "c1",
      clientName: "Acme India",
      projectName: "Portal MVP",
      brand: brandFixture,
      document: {
        id: "22222222-2222-4222-8222-222222222222",
        kind: "agreement",
        title: "Service Agreement",
        content: { type: "doc", content: [] },
        updatedAt: "2026-12-01T10:00:00.000Z",
        lockedAt: null,
        acceptance: null,
      },
    });
    const docTree = await PortalDocumentPage({
      params: Promise.resolve({
        token: "tok-valid-123456",
        docId: "22222222-2222-4222-8222-222222222222",
      }),
      searchParams: Promise.resolve({}),
    });
    const { unmount: unmountDoc } = render(docTree);
    expect(screen.getByTestId("agreement-accept-card")).toBeInTheDocument();
    unmountDoc();

    // 4. Founder ?preview=1 disables live acceptance form cleanly
    getFounderSessionMock.mockResolvedValueOnce({
      user: { id: "u1", email: "founder@example.com", name: "Founder" },
    });
    loadPortalDocumentMock.mockResolvedValueOnce({
      clientId: "c1",
      clientName: "Acme India",
      projectName: "Portal MVP",
      brand: brandFixture,
      document: {
        id: "22222222-2222-4222-8222-222222222222",
        kind: "agreement",
        title: "Service Agreement",
        content: { type: "doc", content: [] },
        updatedAt: "2026-12-01T10:00:00.000Z",
        lockedAt: null,
        acceptance: null,
      },
    });
    const previewDocTree = await PortalDocumentPage({
      params: Promise.resolve({
        token: "tok-valid-123456",
        docId: "22222222-2222-4222-8222-222222222222",
      }),
      searchParams: Promise.resolve({ preview: "1" }),
    });
    const { unmount: unmountPreview } = render(previewDocTree);
    expect(screen.queryByTestId("agreement-accept-card")).not.toBeInTheDocument();
    expect(screen.getByText(/founder preview:/i)).toBeInTheDocument();
    unmountPreview();
  });

  it("renders NewClientPage ?from= prefill dropping archived fields, DashboardPage searchParams, and loading skeletons", async () => {
    const { default: NewClientPage } = await import("@/app/(app)/clients/new/page");
    const { default: DashboardPage } = await import("@/app/(app)/page");

    const fieldsFixture: FieldDefinitionDto[] = [
      {
        id: "f1",
        key: "project_fee",
        label: "Project Fee",
        type: "currency_inr",
        required: true,
        defaultValue: null,
        system: false,
        sort: 10,
        archivedAt: null,
      },
    ];
    listFieldsMock.mockResolvedValueOnce(fieldsFixture);
    getSettingsMock.mockResolvedValueOnce(brandFixture);
    getClientByIdMock.mockResolvedValueOnce({
      id: "11111111-1111-4111-8111-111111111111",
      clientName: "Old Client Co",
      fieldValues: {
        client_name: "Old Client Co",
        project_fee: "₹75,000",
        archived_extra: "Drop Me",
      },
    });

    const newClientTree = await NewClientPage({
      searchParams: Promise.resolve({ from: "11111111-1111-4111-8111-111111111111" }),
    });
    const { unmount: unmountNew } = render(newClientTree);
    expect(screen.getByTestId("duplicate-client-banner")).toHaveTextContent("Old Client Co");
    expect((screen.getByLabelText(/project fee/i) as HTMLInputElement).value).toBe("₹75,000");
    unmountNew();

    listDashboardClientsMock.mockResolvedValueOnce({
      query: { status: "onboarding", sort: "newest", overdueOnly: false, q: "50%", page: 2 },
      items: [],
      totalMatching: 0,
      totalPages: 1,
      tabCounts: { onboarding: 0, active: 0, all: 0, archived: 0 },
    });
    const dashTree = await DashboardPage({
      searchParams: Promise.resolve({ status: "onboarding", sort: "newest", q: "50%", page: "2" }),
    });
    const { unmount: unmountDash } = render(dashTree);
    expect(screen.getByTestId("dashboard-empty-state")).toHaveTextContent("50%");
    unmountDash();

    render(<DashboardLoading />);
    expect(screen.getByLabelText("Loading dashboard")).toHaveAttribute("aria-busy", "true");
    render(<ClientWorkspaceLoading />);
    expect(screen.getByLabelText("Loading client workspace")).toHaveAttribute("aria-busy", "true");
  });
});
