import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BrandingForm } from "@/components/settings/branding-form";

vi.mock("@/server/actions/settings", () => ({
  updateSettingsAction: vi.fn(),
}));

describe("BrandingForm (TC-F11-01, TC-F11-03)", () => {
  const initialSettings = {
    id: "set_1",
    companyName: "Your Company",
    logoDataUrl: null,
    brandColor: "#1d4ed8",
    contactEmail: null,
    contactPhone: null,
    address: null,
    defaultBookingUrl: null,
    updatedAt: "2026-12-01T00:00:00Z",
  };

  it("updates PDF and portal header previews live when name and colour change (TC-F11-01)", () => {
    render(<BrandingForm initialSettings={initialSettings} />);

    fireEvent.change(screen.getByLabelText("Company name"), {
      target: { value: "Nava Digital" },
    });
    fireEvent.change(screen.getByLabelText("Brand colour (hex)"), {
      target: { value: "#0f172a" },
    });

    expect(screen.getByTestId("pdf-header-preview")).toHaveTextContent("Nava Digital");
    expect(screen.getByTestId("portal-header-preview")).toHaveTextContent("Nava Digital");
  });

  it("shows a contrast warning when a low-contrast colour is entered (TC-F11-03)", () => {
    render(<BrandingForm initialSettings={initialSettings} />);

    fireEvent.change(screen.getByLabelText("Brand colour (hex)"), {
      target: { value: "#facc15" },
    });

    expect(screen.getByRole("status")).toHaveTextContent("Low contrast on white");
  });
});
