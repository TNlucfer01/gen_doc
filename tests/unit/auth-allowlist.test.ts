import { describe, expect, it } from "vitest";
import { isEmailAllowed, parseAllowedEmails } from "@/lib/auth-allowlist";

describe("parseAllowedEmails", () => {
  it("parses, trims, and lowercases comma-separated emails", () => {
    const parsed = parseAllowedEmails(" Founder1@Example.com , founder2@example.com ,, ");
    expect(Array.from(parsed)).toEqual(["founder1@example.com", "founder2@example.com"]);
  });

  it("returns an empty set when missing or blank", () => {
    expect(parseAllowedEmails(undefined).size).toBe(0);
    expect(parseAllowedEmails("   ").size).toBe(0);
  });
});

describe("isEmailAllowed", () => {
  const allowList = "founder1@company.in,founder2@company.in";

  it("allows listed emails case-insensitively", () => {
    expect(isEmailAllowed("Founder1@Company.in", allowList)).toBe(true);
    expect(isEmailAllowed("founder2@company.in", allowList)).toBe(true);
  });

  it("refuses unlisted or blank emails and empty allow-lists", () => {
    expect(isEmailAllowed("stranger@gmail.com", allowList)).toBe(false);
    expect(isEmailAllowed("", allowList)).toBe(false);
    expect(isEmailAllowed(null, allowList)).toBe(false);
    expect(isEmailAllowed("founder1@company.in", "")).toBe(false);
    expect(isEmailAllowed("founder1@company.in", undefined)).toBe(false);
  });
});
