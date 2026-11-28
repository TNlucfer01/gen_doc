import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TemplateEditorClient } from "@/components/templates/template-editor-client";
import { TemplateList } from "@/components/templates/template-list";
import type { FieldDefinitionDto, SettingsDto, TemplateDto } from "@/server/dal/dto";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, refresh: vi.fn() }),
}));

const createTemplateActionMock = vi.fn();
const updateTemplateActionMock = vi.fn();
const duplicateTemplateActionMock = vi.fn();
const archiveTemplateActionMock = vi.fn();
const reorderTemplatesActionMock = vi.fn();

vi.mock("@/server/actions/templates", () => ({
  createTemplateAction: (...args: unknown[]) => createTemplateActionMock(...args),
  updateTemplateAction: (...args: unknown[]) => updateTemplateActionMock(...args),
  duplicateTemplateAction: (...args: unknown[]) => duplicateTemplateActionMock(...args),
  archiveTemplateAction: (...args: unknown[]) => archiveTemplateActionMock(...args),
  reorderTemplatesAction: (...args: unknown[]) => reorderTemplatesActionMock(...args),
}));

const sampleTemplate: TemplateDto = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Welcome Document",
  kind: "welcome",
  content: {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [
          { type: "text", text: "Hello " },
          { type: "field", attrs: { key: "client_name" } },
          { type: "text", text: " — legacy: " },
          { type: "field", attrs: { key: "archived_field" } },
        ],
      },
    ],
  },
  autoCreate: true,
  defaultShowInPortal: true,
  sort: 10,
  archivedAt: null,
  updatedAt: "2026-11-28T00:00:00.000Z",
};

const sampleFields: FieldDefinitionDto[] = [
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
  },
  {
    id: "f2",
    key: "archived_field",
    label: "Old Field",
    type: "text",
    required: false,
    defaultValue: null,
    system: false,
    sort: 20,
    archivedAt: "2026-11-27T00:00:00.000Z",
  },
];

const sampleSettings: SettingsDto = {
  id: "s1",
  companyName: "Acme Studio",
  logoDataUrl: null,
  brandColor: "#2563eb",
  contactEmail: "hello@acme.test",
  contactPhone: null,
  address: null,
  defaultBookingUrl: null,
  updatedAt: "2026-11-28T00:00:00.000Z",
};

describe("Templates UI", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders list and duplicates a template", async () => {
    duplicateTemplateActionMock.mockResolvedValue({
      ok: true,
      data: {
        ...sampleTemplate,
        id: "22222222-2222-4222-8222-222222222222",
        name: "Welcome Document (Copy)",
      },
    });

    render(<TemplateList initialTemplates={[sampleTemplate]} />);
    expect(screen.getByRole("link", { name: "Welcome Document" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /duplicate/i }));
    await waitFor(() => {
      expect(screen.getByText("Welcome Document (Copy)")).toBeInTheDocument();
    });
  });

  it("shows missing/archived field warning (TC-F09-03) and switches to preview", () => {
    render(
      <TemplateEditorClient
        initialTemplate={sampleTemplate}
        fields={sampleFields}
        settings={sampleSettings}
      />,
    );

    expect(screen.getByTestId("template-field-warning")).toHaveTextContent("archived_field");

    fireEvent.click(screen.getByRole("button", { name: /preview/i }));
    expect(screen.getByTestId("template-sample-preview")).toHaveTextContent("Sample Client Name");
  });
});
