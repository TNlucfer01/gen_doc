import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TiptapEditor } from "@/components/editor/tiptap-editor";

describe("TiptapEditor (T-M2-06)", () => {
  it("renders formatting toolbar, Insert field button, and existing field chips", async () => {
    const onChange = vi.fn();

    render(
      <TiptapEditor
        fields={[
          { key: "client_name", label: "Client Name" },
          { key: "old_field", label: "Old Field", archived: true },
        ]}
        initialContent={{
          type: "doc",
          content: [
            {
              type: "paragraph",
              content: [
                { type: "text", text: "Hello " },
                { type: "field", attrs: { key: "client_name" } },
                { type: "text", text: " " },
                { type: "field", attrs: { key: "old_field" } },
              ],
            },
          ],
        }}
        onChange={onChange}
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Insert field" })).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: "Heading 1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Insert table" })).toBeInTheDocument();
    expect(screen.getByText("Client Name")).toBeInTheDocument();
    expect(screen.getByText("Old Field")).toBeInTheDocument();
  });
});
