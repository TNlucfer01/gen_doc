import { describe, expect, it } from "vitest";
import {
  addDaysToIsoDate,
  addMinutes,
  formatElapsedSince,
  formatIstDate,
  formatIstDateTime,
  isChecklistItemOverdue,
  toIstDateInputString,
} from "@/lib/time";

describe("time helpers (IST, offsets, overdue)", () => {
  it("formats dates and datetimes in IST accurately", () => {
    expect(formatIstDate("2026-12-01")).toBe("01 Dec 2026");
    // 2026-12-01T10:30:00Z = 16:00 IST
    expect(formatIstDateTime("2026-12-01T10:30:00.000Z")).toBe("01 Dec 2026, 4:00 PM IST");
    // Naive datetime-local interpreted as IST
    expect(formatIstDateTime("2026-12-01T16:00")).toBe("01 Dec 2026, 4:00 PM IST");
    expect(toIstDateInputString("2026-12-01T20:00:00.000Z")).toBe("2026-12-02");
  });

  it("computes calendar day offsets and due times without DST drift", () => {
    expect(addDaysToIsoDate("2026-12-01", 7)).toBe("2026-12-08");
    expect(addDaysToIsoDate("2026-12-30", 3)).toBe("2027-01-02");

    const base = new Date("2026-12-01T10:00:00.000Z");
    const due = addMinutes(base, 60);
    expect(due.toISOString()).toBe("2026-12-01T11:00:00.000Z");

    expect(isChecklistItemOverdue(due, null, new Date("2026-12-01T10:59:59.000Z"))).toBe(false);
    expect(isChecklistItemOverdue(due, null, new Date("2026-12-01T11:01:00.000Z"))).toBe(true);
    expect(
      isChecklistItemOverdue(due, "2026-12-01T10:50:00.000Z", new Date("2026-12-01T12:00:00.000Z")),
    ).toBe(false);
  });

  it("formats elapsed duration since yes", () => {
    const start = new Date("2026-12-01T10:00:00.000Z");
    expect(formatElapsedSince(start, new Date("2026-12-01T10:42:00.000Z"))).toBe(
      "42 min since yes",
    );
    expect(formatElapsedSince(start, new Date("2026-12-01T11:15:00.000Z"))).toBe(
      "1 hr 15 min since yes",
    );
    expect(formatElapsedSince(start, new Date("2026-12-04T12:00:00.000Z"))).toBe(
      "3 days since yes",
    );
  });
});
