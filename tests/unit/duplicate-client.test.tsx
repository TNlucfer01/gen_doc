import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ClientWorkspace } from "@/components/clients/client-workspace";
import { NewClientForm } from "@/components/clients/new-client-form";
import { extractDuplicateClientFieldValues } from "@/lib/clients";
import type { ClientDetailDto, FieldDefinitionDto } from "@/server/dal/dto";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

const createClientActionMock = vi.fn();

vi.mock("@/server/actions/clients", () => ({
  createClientAction: (...args: unknown[]) => createClientActionMock(...args),
  updateClientStatusAction: vi.fn(),
  updateClientFieldsAction: vi.fn(),
  refillClientMarkersAction: vi.fn(),
  deleteClientAction: vi.fn(),
  toggleClientPortalAction: vi.fn(),
  resetClientPortalPinAction: vi.fn(),
}));

vi.mock("@/server/actions/documents", () => ({
  createDocumentFromTemplateAction: vi.fn(),
  toggleDocumentPortalVisibilityAction: vi.fn(),
}));

const fieldDefs: FieldDefinitionDto[] = [
  {
    id: "f-fee",
    key: "project_fee",
    label: "Project Fee",
    type: "currency_inr",
    required: true,
    defaultValue: null,
    system: false,
    sort: 10,
    archivedAt: null,
  },
  {
    id: "f-archived",
    key: "legacy_field",
    label: "Legacy Field",
    type: "text",
    required: false,
    defaultValue: null,
    system: false,
    sort: 20,
    archivedAt: "2026-11-30T00:00:00.000Z",
  },
];

describe("Duplicate client (T-M4-07 / TC-F17-01..02)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("drops archived fields and system identity fields when extracting duplicate values (TC-F17-02)", () => {
    const prefill = extractDuplicateClientFieldValues(
      {
        client_name: "Acme India",
        project_name: "Old Portal",
        said_yes_at: "2026-12-01T10:00:00.000Z",
        start_date: "2026-12-02",
        portal_link: "https://old.example/p/tok",
        project_fee: "₹50,000",
        legacy_field: "Should Be Dropped",
      },
      fieldDefs,
    );

    expect(prefill).toEqual({ project_fee: "₹50,000" });
    expect(prefill.legacy_field).toBeUndefined();
    expect(prefill.client_name).toBeUndefined();
  });

  it("prefills copied fee with blank client/project names and creates fresh client on submit (TC-F17-01)", async () => {
    createClientActionMock.mockResolvedValueOnce({
      ok: true,
      data: {
        client: { id: "new-c", clientName: "Beta Corp", projectName: "Beta Portal" },
        plainPin: "894321",
        portalUrl: "https://app.example/p/newtok",
        generatedDocumentsCount: 10,
      },
    });

    const prefill = extractDuplicateClientFieldValues(
      {
        client_name: "Acme India",
        project_fee: "₹50,000",
        legacy_field: "Should Not Appear",
      },
      fieldDefs,
    );

    render(
      <NewClientForm
        fields={fieldDefs}
        defaultBookingUrl="https://cal.example/call"
        defaultSaidYesAt="2026-12-02T10:00"
        defaultStartDate="2026-12-03"
        initialFieldValues={prefill}
        duplicatedFromName="Acme India"
      />,
    );

    expect(screen.getByTestId("duplicate-client-banner")).toHaveTextContent("Acme India");
    expect((screen.getByLabelText(/client name/i) as HTMLInputElement).value).toBe("");
    expect((screen.getByLabelText(/project name/i) as HTMLInputElement).value).toBe("");
    expect((screen.getByLabelText(/project fee/i) as HTMLInputElement).value).toBe("₹50,000");
    expect(screen.queryByLabelText(/legacy field/i)).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/client name/i), { target: { value: "Beta Corp" } });
    fireEvent.change(screen.getByLabelText(/project name/i), { target: { value: "Beta Portal" } });
    fireEvent.click(screen.getByRole("button", { name: /create client & generate documents/i }));

    await waitFor(() => {
      expect(createClientActionMock).toHaveBeenCalledWith({
        clientName: "Beta Corp",
        projectName: "Beta Portal",
        saidYesAt: "2026-12-02T10:00",
        startDate: "2026-12-03",
        fieldValues: { project_fee: "₹50,000" },
      });
    });

    expect(screen.getByTestId("one-time-portal-pin")).toHaveTextContent("894321");
  });

  it("renders Duplicate button linking to /clients/new?from=<clientId> on workspace", () => {
    const client: ClientDetailDto = {
      id: "11111111-1111-4111-8111-111111111111",
      status: "onboarding",
      clientName: "Acme India",
      projectName: "Old Portal",
      saidYesAt: "2026-12-01T10:00:00.000Z",
      startDate: "2026-12-02",
      portalEnabled: true,
      archivedAt: null,
      fieldValues: { client_name: "Acme India", project_fee: "₹50,000" },
      portalToken: "tok",
      createdAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-01T10:00:00.000Z",
    };

    render(
      <ClientWorkspace
        initialClient={client}
        initialDocuments={[]}
        fields={fieldDefs}
        timelineItems={[]}
        checklistItems={[]}
        activityLogs={[]}
        portalUrl="https://app.example/p/tok"
      />,
    );

    expect(screen.getByRole("link", { name: /duplicate/i })).toHaveAttribute(
      "href",
      "/clients/new?from=11111111-1111-4111-8111-111111111111",
    );
  });
});
