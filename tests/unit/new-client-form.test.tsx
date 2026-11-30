import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NewClientForm } from "@/components/clients/new-client-form";
import type { FieldDefinitionDto } from "@/server/dal/dto";

const createClientActionMock = vi.fn();

vi.mock("@/server/actions/clients", () => ({
  createClientAction: (...args: unknown[]) => createClientActionMock(...args),
}));

const fieldsFixture: FieldDefinitionDto[] = [
  {
    id: "1",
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
    id: "2",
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
    id: "3",
    key: "booking_link",
    label: "Booking Link",
    type: "url",
    required: false,
    defaultValue: null,
    system: false,
    sort: 30,
    archivedAt: null,
  },
];

describe("NewClientForm (TC-F01-01, TC-F01-03, TC-F01-04)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks submit when a required custom field is blank", async () => {
    render(
      <NewClientForm
        fields={fieldsFixture}
        defaultBookingUrl="https://cal.example.com"
        defaultSaidYesAt="2026-12-01T15:30"
        defaultStartDate="2026-12-01"
      />,
    );

    fireEvent.change(screen.getByLabelText(/Client Name/i), { target: { value: "Acme" } });
    fireEvent.change(screen.getByLabelText(/Project Name/i), { target: { value: "App" } });
    fireEvent.click(screen.getByRole("button", { name: /create client & generate documents/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Scope of Work is required.");
    expect(createClientActionMock).not.toHaveBeenCalled();
  });

  it("displays the one-time portal PIN and link once created", async () => {
    createClientActionMock.mockResolvedValue({
      ok: true,
      data: {
        client: {
          id: "c-1",
          status: "onboarding",
          clientName: "Acme",
          projectName: "App",
          saidYesAt: "2026-12-01T10:00:00.000Z",
          startDate: "2026-12-01",
          portalEnabled: true,
          archivedAt: null,
          fieldValues: {},
          portalToken: "tok123",
          createdAt: "2026-12-01T10:00:00.000Z",
          updatedAt: "2026-12-01T10:00:00.000Z",
        },
        plainPin: "482910",
        portalUrl: "https://app.example.com/p/tok123",
        generatedDocumentsCount: 12,
      },
    });

    render(
      <NewClientForm
        fields={fieldsFixture}
        defaultBookingUrl="https://cal.example.com"
        defaultSaidYesAt="2026-12-01T15:30"
        defaultStartDate="2026-12-01"
      />,
    );

    fireEvent.change(screen.getByLabelText(/Client Name/i), { target: { value: "Acme" } });
    fireEvent.change(screen.getByLabelText(/Project Name/i), { target: { value: "App" } });
    fireEvent.change(screen.getByLabelText(/Scope of Work/i), {
      target: { value: "Full web onboarding portal" },
    });

    fireEvent.click(screen.getByRole("button", { name: /create client & generate documents/i }));

    await waitFor(() => {
      expect(screen.getByTestId("client-created-pin-panel")).toBeInTheDocument();
    });
    expect(screen.getByTestId("one-time-portal-pin")).toHaveTextContent("482910");
  });
});
