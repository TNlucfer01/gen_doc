import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ClientWorkspace } from "@/components/clients/client-workspace";
import type { ClientDocumentSummaryDto } from "@/server/dal/documents";
import type { ClientDetailDto, FieldDefinitionDto } from "@/server/dal/dto";

const pushMock = vi.fn();
const refreshMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, refresh: refreshMock }),
}));

const updateStatusMock = vi.fn();
const updateFieldsMock = vi.fn();
const refillMarkersMock = vi.fn();
const deleteClientMock = vi.fn();
const togglePortalMock = vi.fn();
const resetPinMock = vi.fn();
const toggleDocVisibilityMock = vi.fn();
const createDocMock = vi.fn();

vi.mock("@/server/actions/clients", () => ({
  updateClientStatusAction: (...args: unknown[]) => updateStatusMock(...args),
  updateClientFieldsAction: (...args: unknown[]) => updateFieldsMock(...args),
  refillClientMarkersAction: (...args: unknown[]) => refillMarkersMock(...args),
  deleteClientAction: (...args: unknown[]) => deleteClientMock(...args),
  toggleClientPortalAction: (...args: unknown[]) => togglePortalMock(...args),
  resetClientPortalPinAction: (...args: unknown[]) => resetPinMock(...args),
}));

vi.mock("@/server/actions/documents", () => ({
  createDocumentFromTemplateAction: (...args: unknown[]) => createDocMock(...args),
  toggleDocumentPortalVisibilityAction: (...args: unknown[]) => toggleDocVisibilityMock(...args),
}));

const clientFixture: ClientDetailDto = {
  id: "11111111-1111-4111-8111-111111111111",
  status: "onboarding",
  clientName: "Acme India",
  projectName: "Customer Portal",
  saidYesAt: "2026-12-01T10:00:00.000Z",
  startDate: "2026-12-01",
  portalEnabled: true,
  archivedAt: null,
  fieldValues: {
    client_name: "Acme India",
    project_name: "Customer Portal",
    booking_link: "",
  },
  portalToken: "tok123",
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
};

const docsFixture: ClientDocumentSummaryDto[] = [
  {
    id: "doc-1",
    clientId: clientFixture.id,
    templateId: "tpl-1",
    kind: "welcome",
    title: "Welcome Document",
    content: { type: "doc", content: [] },
    showInPortal: true,
    lockedAt: null,
    updatedAt: "2026-12-01T10:05:00.000Z",
    missingCount: 1,
    missingLabels: ["Booking Link"],
    acceptedAt: null,
    acceptedByName: null,
  },
];

const fieldsFixture: FieldDefinitionDto[] = [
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
  },
];

describe("ClientWorkspace (T-M2-11 / TC-F01-05, TC-F01-06)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders header, missing-fields banner, and Documents tab", () => {
    render(
      <ClientWorkspace
        initialClient={clientFixture}
        initialDocuments={docsFixture}
        fields={fieldsFixture}
        timelineItems={[]}
        checklistItems={[]}
        activityLogs={[]}
        portalUrl="https://app.example.com/p/tok123"
      />,
    );

    expect(screen.getByRole("heading", { name: "Acme India" })).toBeInTheDocument();
    expect(screen.getByTestId("missing-fields-banner")).toHaveTextContent("Booking Link");
    expect(screen.getByRole("link", { name: "Welcome Document" })).toBeInTheDocument();
    expect(screen.getByText("1 missing")).toBeInTheDocument();
  });

  it("requires exact client name before enabling permanent delete (TC-F01-05)", () => {
    render(
      <ClientWorkspace
        initialClient={clientFixture}
        initialDocuments={docsFixture}
        fields={fieldsFixture}
        timelineItems={[]}
        checklistItems={[]}
        activityLogs={[]}
        portalUrl="https://app.example.com/p/tok123"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /delete client/i }));
    const confirmBtn = screen.getByRole("button", { name: /confirm permanent delete/i });
    expect(confirmBtn).toBeDisabled();

    const input = screen.getByLabelText(/client name/i);
    fireEvent.change(input, { target: { value: "Wrong Client" } });
    expect(confirmBtn).toBeDisabled();

    fireEvent.change(input, { target: { value: "Acme India" } });
    expect(confirmBtn).toBeEnabled();
  });

  it("supports preview link, portal on/off, reset PIN once, and show-in-portal toggle (T-M3-05)", async () => {
    togglePortalMock.mockResolvedValueOnce({
      ok: true,
      data: { ...clientFixture, portalEnabled: false },
    });
    resetPinMock.mockResolvedValueOnce({
      ok: true,
      data: { client: clientFixture, portalPin: "654321" },
    });
    toggleDocVisibilityMock.mockResolvedValueOnce({
      ok: true,
      data: { ...docsFixture[0], showInPortal: false },
    });

    render(
      <ClientWorkspace
        initialClient={clientFixture}
        initialDocuments={docsFixture}
        fields={fieldsFixture}
        timelineItems={[]}
        checklistItems={[]}
        activityLogs={[]}
        portalUrl="https://app.example.com/p/tok123"
      />,
    );

    const previewLink = screen.getByRole("link", { name: /preview portal/i });
    expect(previewLink).toHaveAttribute("href", "/p/tok123?preview=1");
    expect(previewLink).toHaveAttribute("target", "_blank");

    fireEvent.click(screen.getByRole("button", { name: /turn portal off/i }));
    await waitFor(() => {
      expect(togglePortalMock).toHaveBeenCalledWith({
        id: clientFixture.id,
        enabled: false,
      });
    });
    expect(screen.getByText("Portal off")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /reset pin/i }));
    fireEvent.click(screen.getByRole("button", { name: /generate new pin/i }));
    await waitFor(() => {
      expect(resetPinMock).toHaveBeenCalledWith({ id: clientFixture.id });
    });
    expect(screen.getByTestId("reset-portal-pin-value")).toHaveTextContent("654321");
    fireEvent.click(screen.getByRole("button", { name: /^done$/i }));

    fireEvent.click(screen.getByRole("button", { name: /hide from portal/i }));
    await waitFor(() => {
      expect(toggleDocVisibilityMock).toHaveBeenCalledWith({
        id: "doc-1",
        showInPortal: false,
      });
    });
    expect(screen.getByRole("button", { name: /show in portal/i })).toBeInTheDocument();
  });
});
