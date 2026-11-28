import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DocumentEditorClient } from "@/components/clients/document-editor-client";
import type { ClientDocumentSummaryDto } from "@/server/dal/documents";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("@/server/actions/documents", () => ({
  updateClientDocumentAction: vi.fn(),
  toggleDocumentPortalVisibilityAction: vi.fn(),
  deleteClientDocumentAction: vi.fn(),
  recordDocumentTextExportAction: vi.fn().mockResolvedValue({ ok: true, data: { logged: true } }),
}));

const baseDoc: ClientDocumentSummaryDto = {
  id: "22222222-2222-4222-8222-222222222222",
  clientId: "11111111-1111-4111-8111-111111111111",
  templateId: null,
  kind: "agreement",
  title: "Service Agreement",
  content: {
    type: "doc",
    content: [
      { type: "paragraph", content: [{ type: "text", text: "Scope text [Deposit Amount]" }] },
    ],
  },
  showInPortal: true,
  lockedAt: null,
  updatedAt: "2026-12-01T10:00:00.000Z",
  missingCount: 1,
  missingLabels: ["Deposit Amount"],
  acceptedAt: null,
  acceptedByName: null,
};

describe("DocumentEditorClient (TC-F10-01, TC-F10-05)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders editable toolbar, save/delete controls, and missing markers banner when unlocked", () => {
    render(
      <DocumentEditorClient
        initialDocument={baseDoc}
        client={{
          id: baseDoc.clientId,
          clientName: "Acme India",
          projectName: "Portal App",
        }}
      />,
    );

    expect(screen.getByTestId("document-missing-markers-banner")).toHaveTextContent(
      "Deposit Amount",
    );
    expect(screen.getByRole("button", { name: /^save$/i })).toBeEnabled();
    expect(screen.getByRole("button", { name: /^delete$/i })).toBeEnabled();
    expect(screen.getByLabelText(/document title/i)).toBeEnabled();
  });

  it("switches to read-only locked mode and disables edit/delete when locked (TC-F10-05)", () => {
    render(
      <DocumentEditorClient
        initialDocument={{
          ...baseDoc,
          missingCount: 0,
          missingLabels: [],
          lockedAt: "2026-12-01T11:00:00.000Z",
          acceptedAt: "2026-12-01T11:00:00.000Z",
          acceptedByName: "Riya Sharma",
        }}
        client={{
          id: baseDoc.clientId,
          clientName: "Acme India",
          projectName: "Portal App",
        }}
      />,
    );

    expect(screen.getByTestId("locked-document-banner")).toHaveTextContent("Riya Sharma");
    expect(screen.getByLabelText(/document title/i)).toBeDisabled();
    expect(screen.queryByRole("button", { name: /^save$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^delete$/i })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /download pdf/i })).toHaveAttribute(
      "href",
      `/api/documents/${baseDoc.id}/pdf`,
    );
    expect(screen.getByRole("link", { name: /download word/i })).toHaveAttribute(
      "href",
      `/api/documents/${baseDoc.id}/docx`,
    );
  });

  it("opens fallback selectable text dialog if clipboard access is blocked", async () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: vi.fn().mockRejectedValue(new Error("Clipboard denied")),
      },
    });

    render(
      <DocumentEditorClient
        initialDocument={baseDoc}
        client={{
          id: baseDoc.clientId,
          clientName: "Acme India",
          projectName: "Portal App",
        }}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /copy as text/i }));

    await waitFor(() => {
      expect(screen.getByTestId("copy-fallback-textarea")).toBeInTheDocument();
    });
    expect(screen.getByTestId("copy-fallback-textarea")).toHaveValue("Scope text [Deposit Amount]");
  });
});
