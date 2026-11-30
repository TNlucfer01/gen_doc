import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ChecklistTabPanel } from "@/components/clients/checklist-tab-panel";
import type { ClientChecklistItemDto } from "@/server/dal/dto";

const toggleMock = vi.fn();
const createMock = vi.fn();
const updateMock = vi.fn();
const deleteMock = vi.fn();

vi.mock("@/server/actions/checklist", () => ({
  toggleClientChecklistItemAction: (...args: unknown[]) => toggleMock(...args),
  createClientChecklistItemAction: (...args: unknown[]) => createMock(...args),
  updateClientChecklistItemAction: (...args: unknown[]) => updateMock(...args),
  deleteClientChecklistItemAction: (...args: unknown[]) => deleteMock(...args),
}));

const baseItem: ClientChecklistItemDto = {
  id: "chk-1",
  clientId: "client-1",
  section: "first_hour",
  groupLabel: "1. Agreement signed",
  label: "Send it for e-signature",
  dueAt: "2026-12-01T11:00:00.000Z", // due 60m after 10:00Z
  doneAt: null,
  doneBy: null,
  documentId: "doc-1",
  marker: null,
  sort: 10,
};

describe("ChecklistTabPanel (TC-F08-01..03, TC-F08-05)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders timer, progress bar, linked document shortcut, and flags open items overdue after 60m (TC-F08-02)", async () => {
    vi.setSystemTime(new Date("2026-12-01T10:42:00.000Z"));

    render(
      <ChecklistTabPanel
        clientId="client-1"
        saidYesAt="2026-12-01T10:00:00.000Z"
        initialNowIso="2026-12-01T10:42:00.000Z"
        initialItems={[baseItem]}
      />,
    );

    expect(screen.getByTestId("checklist-timer")).toHaveTextContent("42 min since yes");
    expect(screen.queryByTestId("checklist-overdue-count")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /open document/i })).toHaveAttribute(
      "href",
      "/clients/client-1/documents/doc-1",
    );

    // Advance clock +19 min -> 61 min since yes (> dueAt)
    act(() => {
      vi.setSystemTime(new Date("2026-12-01T11:01:00.000Z"));
      vi.advanceTimersByTime(30_000);
    });

    expect(screen.getByTestId("checklist-overdue-count")).toHaveTextContent("1 overdue");
    expect(screen.getByTestId("checklist-item-chk-1")).toHaveTextContent("Overdue");
  });

  it("updates progress bar on tick and restores open/overdue on untick (TC-F08-03, TC-F08-05)", async () => {
    vi.useRealTimers();
    toggleMock
      .mockResolvedValueOnce({
        ok: true,
        data: { ...baseItem, doneAt: "2026-12-01T10:45:00.000Z", doneBy: "user-1" },
      })
      .mockResolvedValueOnce({
        ok: true,
        data: { ...baseItem, doneAt: null, doneBy: null },
      });

    render(
      <ChecklistTabPanel
        clientId="client-1"
        saidYesAt="2026-12-01T10:00:00.000Z"
        initialNowIso="2026-12-01T11:05:00.000Z"
        initialItems={[baseItem]}
      />,
    );

    expect(screen.getByTestId("checklist-overdue-count")).toHaveTextContent("1 overdue");
    const checkbox = screen.getByRole("checkbox");
    fireEvent.click(checkbox);

    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByText("1 of 1 tasks done (100%)")).toBeInTheDocument();
    expect(screen.queryByTestId("checklist-overdue-count")).not.toBeInTheDocument();

    fireEvent.click(checkbox);
    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByText("0 of 1 tasks done (0%)")).toBeInTheDocument();
    expect(screen.getByTestId("checklist-overdue-count")).toHaveTextContent("1 overdue");
  });
});
