import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PortalHomeView } from "@/components/portal/portal-home-view";
import { PortalPinScreen } from "@/components/portal/portal-pin-screen";
import type { PortalWorkspaceDto } from "@/server/dal/portal";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

const unlockMock = vi.fn();

vi.mock("@/server/actions/portal", () => ({
  unlockPortalWithPinAction: (...args: unknown[]) => unlockMock(...args),
}));

const workspaceFixture: PortalWorkspaceDto = {
  clientId: "c1",
  token: "tok-abcdef-123456",
  clientName: "Acme India",
  projectName: "Customer Portal",
  bookingLink: "https://calendar.app.google/demo",
  brand: {
    id: "s1",
    companyName: "Studio Craft",
    logoDataUrl: null,
    brandColor: "#2563eb",
    contactEmail: "hello@studiocraft.in",
    contactPhone: "+91 98765 43210",
    address: "Bengaluru",
    defaultBookingUrl: null,
    updatedAt: "2026-12-01T00:00:00.000Z",
  },
  introDocument: {
    id: "doc-intro",
    kind: "portal_intro",
    title: "Portal Intro",
    content: {
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: "Welcome to your portal" }] }],
    },
    updatedAt: "2026-12-01T00:00:00.000Z",
    lockedAt: null,
    acceptance: null,
  },
  pendingAgreement: { id: "doc-agr", title: "Service Agreement" },
  acceptedAgreement: null,
  timeline: [
    { id: "tl-1", clientId: "c1", label: "Kickoff", date: "2026-12-01", sort: 10 },
    { id: "tl-2", clientId: "c1", label: "Launch", date: "2026-12-15", sort: 20 },
  ],
  documents: [
    {
      id: "doc-agr",
      kind: "agreement",
      title: "Service Agreement",
      content: { type: "doc", content: [] },
      updatedAt: "2026-12-01T10:00:00.000Z",
      lockedAt: null,
      acceptance: null,
    },
  ],
};

describe("Client Portal UI (TC-F05-01, TC-F05-02, TC-F05-06)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders brand, PIN validation error, and lockout message on PortalPinScreen", async () => {
    render(
      <PortalPinScreen
        token="tok-abcdef-123456"
        companyName="Studio Craft"
        logoDataUrl={null}
        brandColor="#2563eb"
        projectName="Customer Portal"
        initialLockedMinutes={12}
      />,
    );

    expect(screen.getByText("Studio Craft")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Try again in 12 minutes.");

    fireEvent.change(screen.getByLabelText(/portal pin/i), { target: { value: "12" } });
    fireEvent.click(screen.getByRole("button", { name: /unlock portal/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Please enter your 4–6 digit PIN.");
    expect(unlockMock).not.toHaveBeenCalled();
  });

  it("renders intro, agreement CTA, booking link, timeline, documents, and footer", () => {
    render(
      <PortalHomeView
        workspace={workspaceFixture}
        isFounderPreview={false}
        todayIso="2026-12-02"
      />,
    );

    expect(screen.getByText("Welcome to your portal")).toBeInTheDocument();
    expect(screen.getByText(/awaiting your acceptance/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /open booking page/i })).toHaveAttribute(
      "href",
      "https://calendar.app.google/demo",
    );
    expect(screen.getByText("Kickoff")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Service Agreement" })).toBeInTheDocument();
    expect(
      screen.getByText(/private client portal protected by your access pin/i),
    ).toBeInTheDocument();
  });
});
