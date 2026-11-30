import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TimelineTabPanel } from "@/components/clients/timeline-tab-panel";

const createMock = vi.fn();
const updateMock = vi.fn();
const deleteMock = vi.fn();
const recalculateMock = vi.fn();

vi.mock("@/server/actions/timeline", () => ({
  createClientTimelineItemAction: (...args: unknown[]) => createMock(...args),
  updateClientTimelineItemAction: (...args: unknown[]) => updateMock(...args),
  deleteClientTimelineItemAction: (...args: unknown[]) => deleteMock(...args),
  recalculateClientTimelineAction: (...args: unknown[]) => recalculateMock(...args),
}));

describe("TimelineTabPanel (TC-F12-02, TC-F12-03)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("opens in-app confirmation modal on recalculate and resets dates cleanly (TC-F12-03)", async () => {
    recalculateMock.mockResolvedValue({
      ok: true,
      data: [
        { id: "new-1", clientId: "c1", label: "Kickoff", date: "2026-12-01", sort: 10 },
        {
          id: "new-2",
          clientId: "c1",
          label: "First progress update",
          date: "2026-12-08",
          sort: 20,
        },
      ],
    });

    render(
      <TimelineTabPanel
        clientId="c1"
        startDate="2026-12-01"
        initialItems={[
          { id: "old-1", clientId: "c1", label: "Manual milestone", date: "2026-12-15", sort: 10 },
        ]}
      />,
    );

    expect(screen.getByText("Manual milestone")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /recalculate from start date/i }));
    expect(screen.getByText(/recalculate timeline from start date\?/i)).toBeInTheDocument();
    expect(recalculateMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /confirm recalculate/i }));

    await waitFor(() => {
      expect(screen.getByText("First progress update")).toBeInTheDocument();
    });
    expect(screen.queryByText("Manual milestone")).not.toBeInTheDocument();
  });
});
