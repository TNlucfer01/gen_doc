import { describe, expect, it } from "vitest";
import { STARTER_FIELDS, STARTER_TEMPLATES } from "@/db/seed/starter-data";
import { fillTemplateDoc } from "@/lib/render/fill";
import { tiptapToText } from "@/lib/render/to-text";

describe("Strategy call & first-week starter docs (TC-F06-01, TC-F06-04, TC-F07-03)", () => {
  const clientValues = {
    client_name: "Acme Robotics",
    project_name: "Portal Rebuild",
    booking_link: "https://calendar.app.google/acme-kickoff",
    portal_link: "https://app.example.com/p/secret-token",
    call_time: "2026-12-03T16:00",
    scope: "Core web portal and onboarding automation",
    start_date: "2026-12-01",
    assets_needed: "Logo SVGs\nRepo invite\nStaging DNS access",
  };

  it("keeps all strategy-call and internal first-week docs hidden from portal by default (TC-F06-01, TC-F06-04)", () => {
    const expectedPrivateNames = [
      "Booking Message",
      "Call Confirmation Message",
      "Strategy Call Agenda & Discovery Questions",
      "Strategy Call Notes",
      "Recap Message",
      "Project Plan & First Milestone",
      "Asset & Access Request Message",
      "Progress Update",
    ];

    for (const name of expectedPrivateNames) {
      const tpl = STARTER_TEMPLATES.find((item) => item.name === name);
      expect(tpl, `Missing starter template "${name}"`).toBeDefined();
      expect(tpl?.autoCreate).toBe(true);
      expect(tpl?.defaultShowInPortal).toBe(false);

      const filled = fillTemplateDoc(tpl!.content, {
        fields: STARTER_FIELDS,
        values: clientValues,
        timeline: [{ label: "Kickoff", date: "2026-12-01" }],
      });
      const text = tiptapToText(filled.doc);
      expect(text).toContain("Acme Robotics");
    }

    const bookingFilled = fillTemplateDoc(
      STARTER_TEMPLATES.find((t) => t.name === "Booking Message")!.content,
      { fields: STARTER_FIELDS, values: clientValues },
    );
    expect(tiptapToText(bookingFilled.doc)).toContain("https://calendar.app.google/acme-kickoff");
  });

  it("preserves multiline asset list and non-password security note in copy-as-text output (TC-F07-03)", () => {
    const assetTpl = STARTER_TEMPLATES.find((t) => t.name === "Asset & Access Request Message")!;
    const filled = fillTemplateDoc(assetTpl.content, {
      fields: STARTER_FIELDS,
      values: clientValues,
    });
    const plain = tiptapToText(filled.doc);

    expect(plain).toContain("Logo SVGs");
    expect(plain).toContain("Repo invite");
    expect(plain).toContain("Staging DNS access");
    expect(plain.toLowerCase()).toContain("never send passwords");
  });
});
