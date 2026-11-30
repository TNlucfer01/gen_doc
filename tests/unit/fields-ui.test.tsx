import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FieldsManager } from "@/components/settings/fields-manager";

vi.mock("@/server/actions/fields", () => ({
  createFieldAction: vi.fn(),
  updateFieldAction: vi.fn(),
  archiveFieldAction: vi.fn(),
  reorderFieldsAction: vi.fn(),
}));

describe("FieldsManager (TC-F09-02)", () => {
  it("shows validation error when adding key 'Deposit Amount' and protects system fields", () => {
    render(
      <FieldsManager
        initialFields={[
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
            key: "scope_summary",
            label: "Scope Summary",
            type: "long_text",
            required: false,
            defaultValue: null,
            system: false,
            sort: 20,
            archivedAt: null,
          },
        ]}
      />,
    );

    fireEvent.change(screen.getByLabelText("Key (immutable)"), {
      target: { value: "Deposit Amount" },
    });
    fireEvent.change(screen.getByLabelText("Label"), {
      target: { value: "Deposit Amount" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add field" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Key must start with a lowercase letter");
    // Only custom field shows Archive button; system field does not.
    expect(screen.getAllByRole("button", { name: "Archive" })).toHaveLength(1);
  });
});
