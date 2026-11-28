import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardClient } from "@/components/dashboard/dashboard-client";
import type { DashboardClientRowDto } from "@/lib/clients-query";

const replaceMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock }),
  usePathname: () => "/",
}));

const sampleClients: DashboardClientRowDto[] = [
  {
    id: "c1",
    status: "onboarding",
    clientName: "Acme India",
    projectName: "Customer Portal",
    saidYesAt: "2026-12-01T10:00:00.000Z",
    startDate: "2026-12-02",
    portalEnabled: true,
    portalToken: "tok1",
    archivedAt: null,
    checklistTotalCount: 10,
    checklistDoneCount: 3,
    overdueCount: 2,
    overdueFirstHourCount: 1,
    overdueFirstWeekCount: 1,
    nextDueAt: "2026-12-01T11:00:00.000Z",
    agreementAccepted: true,
    agreementAcceptedAt: "2026-12-01T10:30:00.000Z",
    depositPaid: true,
    lastActivityAt: "2026-12-01T12:00:00.000Z",
  },
];

describe("DashboardClient UI (T-M3-07, T-M3-08 / TC-F14-01..04, TC-F15-01..03)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders badges, progress, tabs, sort, pagination, and updates URL filters (TC-F14-01..03)", () => {
    render(
      <DashboardClient
        query={{ status: "all", sort: "overdue", overdueOnly: false, q: "", page: 1 }}
        items={sampleClients}
        totalMatching={30}
        totalPages={2}
        tabCounts={{ onboarding: 18, active: 12, all: 30, archived: 1 }}
        initialNowIso="2026-12-01T13:00:00.000Z"
      />,
    );

    expect(screen.getByText("Acme India")).toBeInTheDocument();
    expect(screen.getByTestId("client-overdue-badge-c1")).toHaveTextContent("2 overdue");
    expect(screen.getByText("Agreement accepted")).toBeInTheDocument();
    expect(screen.getByText("Deposit paid")).toBeInTheDocument();
    expect(screen.getByText("3/10 (30%)")).toBeInTheDocument();
    expect(screen.getByTestId("dashboard-pagination")).toHaveTextContent(
      "Showing 1–25 of 30 clients",
    );

    fireEvent.click(screen.getByRole("tab", { name: /archived/i }));
    expect(replaceMock).toHaveBeenCalledWith("/?status=archived");

    fireEvent.change(screen.getByLabelText("Sort"), { target: { value: "newest" } });
    expect(replaceMock).toHaveBeenCalledWith("/?sort=newest");

    fireEvent.click(screen.getByRole("button", { name: /next/i }));
    expect(replaceMock).toHaveBeenCalledWith("/?page=2");
  });

  it("debounces ?q= search and supports clear + no-results empty state (TC-F14-04, TC-F15-01, TC-F15-03)", () => {
    render(
      <DashboardClient
        query={{ status: "all", sort: "overdue", overdueOnly: false, q: "", page: 1 }}
        items={sampleClients}
        totalMatching={1}
        totalPages={1}
        tabCounts={{ onboarding: 1, active: 0, all: 1, archived: 0 }}
        initialNowIso="2026-12-01T13:00:00.000Z"
      />,
    );

    const searchInput = screen.getByLabelText("Search clients");
    fireEvent.change(searchInput, { target: { value: "acme" } });
    expect(replaceMock).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(310);
    });
    expect(replaceMock).toHaveBeenCalledWith("/?q=acme");

    const { rerender } = render(
      <DashboardClient
        query={{ status: "all", sort: "overdue", overdueOnly: false, q: "xyz", page: 1 }}
        items={[]}
        totalMatching={0}
        totalPages={1}
        tabCounts={{ onboarding: 0, active: 0, all: 0, archived: 0 }}
        initialNowIso="2026-12-01T13:00:00.000Z"
      />,
    );

    expect(screen.getByTestId("dashboard-empty-state")).toHaveTextContent(
      "No clients match “xyz”.",
    );
    fireEvent.click(screen.getAllByRole("button", { name: /clear search/i })[0]!);
    expect(replaceMock).toHaveBeenLastCalledWith("/");

    rerender(
      <DashboardClient
        query={{ status: "all", sort: "overdue", overdueOnly: false, q: "", page: 1 }}
        items={[]}
        totalMatching={0}
        totalPages={1}
        tabCounts={{ onboarding: 0, active: 0, all: 0, archived: 0 }}
        initialNowIso="2026-12-01T13:00:00.000Z"
      />,
    );
    expect(screen.getByText("No clients yet.")).toBeInTheDocument();
  });
});
