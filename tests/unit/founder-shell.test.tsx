import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FounderShell } from "@/components/layout/founder-shell";

const pushMock = vi.fn();
const refreshMock = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => "/templates",
  useRouter: () => ({
    push: pushMock,
    refresh: refreshMock,
  }),
}));

vi.mock("@/lib/auth-client", () => ({
  authClient: {
    signOut: vi.fn().mockResolvedValue(undefined),
  },
}));

describe("FounderShell", () => {
  const user = {
    id: "user_1",
    name: "Founder One",
    email: "founder@company.in",
  };

  it("renders sidebar links, active route indicator, and user menu", () => {
    render(
      <FounderShell user={user} companyName="Acme Studio">
        <div>Main content</div>
      </FounderShell>,
    );

    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Clients" })).toHaveAttribute("href", "/clients");
    const templatesLink = screen.getByRole("link", { name: "Templates" });
    expect(templatesLink).toHaveAttribute("href", "/templates");
    expect(templatesLink).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Settings" })).toHaveAttribute("href", "/settings");
    expect(screen.getByRole("link", { name: "New client" })).toHaveAttribute(
      "href",
      "/clients/new",
    );

    expect(screen.getByRole("button", { name: "Account menu" })).toHaveTextContent("Founder One");
    expect(screen.getByText("Main content")).toBeInTheDocument();
  });

  it("toggles mobile navigation drawer", () => {
    render(
      <FounderShell user={user}>
        <div>Page body</div>
      </FounderShell>,
    );

    const toggle = screen.getByRole("button", { name: "Open navigation" });
    fireEvent.click(toggle);
    expect(screen.getByRole("button", { name: "Close navigation" })).toBeInTheDocument();
  });

  it("opens the account dropdown menu without Base UI MenuGroupContext errors", async () => {
    render(
      <FounderShell user={user} companyName="Acme Studio">
        <div>Page body</div>
      </FounderShell>,
    );

    const accountBtn = screen.getByRole("button", { name: "Account menu" });
    fireEvent.pointerDown(accountBtn, { pointerType: "mouse", button: 0 });
    fireEvent.click(accountBtn);
    if (!screen.queryByText("Sign out")) {
      fireEvent.keyDown(accountBtn, { key: "ArrowDown" });
    }
    expect(await screen.findByText("Sign out")).toBeInTheDocument();
  });
});
