import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AgreementAcceptForm } from "@/components/portal/agreement-accept-form";

const refreshMock = vi.fn();
const acceptActionMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: refreshMock }),
}));

vi.mock("@/server/actions/portal", () => ({
  acceptPortalAgreementAction: (...args: unknown[]) => acceptActionMock(...args),
}));

describe("AgreementAcceptForm (T-M3-06 / TC-F02-01..03)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("validates typed name and checkbox before calling acceptPortalAgreementAction", () => {
    render(
      <AgreementAcceptForm
        token="tok_acme_portal_12345"
        documentId="22222222-2222-4222-8222-222222222222"
        documentUpdatedAt="2026-12-01T10:00:00.000Z"
        brandColor="#2563eb"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /accept & lock agreement/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/at least 2 characters/i);
    expect(acceptActionMock).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: "Riya Sharma" } });
    fireEvent.click(screen.getByRole("button", { name: /accept & lock agreement/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/i have read and agree/i);
    expect(acceptActionMock).not.toHaveBeenCalled();
  });

  it("submits acceptance and refreshes on success (and refreshes on stale CONFLICT)", async () => {
    acceptActionMock.mockResolvedValueOnce({
      ok: false,
      error: { code: "CONFLICT", message: "This agreement was updated, please review again." },
    });

    render(
      <AgreementAcceptForm
        token="tok_acme_portal_12345"
        documentId="22222222-2222-4222-8222-222222222222"
        documentUpdatedAt="2026-12-01T10:00:00.000Z"
        brandColor="#2563eb"
      />,
    );

    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: "Riya Sharma" } });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: /accept & lock agreement/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("This agreement was updated");
    });
    expect(refreshMock).toHaveBeenCalledTimes(1);

    acceptActionMock.mockResolvedValueOnce({
      ok: true,
      data: {
        documentId: "22222222-2222-4222-8222-222222222222",
        clientId: "11111111-1111-4111-8111-111111111111",
        typedName: "Riya Sharma",
        acceptedAt: "2026-12-01T10:05:00.000Z",
        ip: "203.0.113.10",
        contentSha256: "abc",
        alreadyAccepted: false,
      },
    });

    fireEvent.click(screen.getByRole("button", { name: /accept & lock agreement/i }));
    await waitFor(() => {
      expect(refreshMock).toHaveBeenCalledTimes(2);
    });
  });
});
