import { describe, expect, it, vi } from "vitest";
import { resolveFounderSession, type FounderSession } from "@/server/auth-session";

const sampleSession: FounderSession = {
  user: {
    id: "user_1",
    email: "founder1@company.in",
    name: "Founder One",
    image: null,
  },
  session: {
    id: "sess_1",
    userId: "user_1",
    expiresAt: new Date("2026-12-31T00:00:00Z"),
  },
};

describe("resolveFounderSession", () => {
  it("returns null immediately when no auth cookie is present", async () => {
    const readSession = vi.fn();
    const revokeSession = vi.fn();

    const result = await resolveFounderSession({
      hasCookie: false,
      readSession,
      revokeSession,
      allowedEmailsRaw: "founder1@company.in",
    });

    expect(result).toBeNull();
    expect(readSession).not.toHaveBeenCalled();
    expect(revokeSession).not.toHaveBeenCalled();
  });

  it("returns the session when email is still on ALLOWED_EMAILS (TC-F13-01)", async () => {
    const revokeSession = vi.fn();

    const result = await resolveFounderSession({
      hasCookie: true,
      readSession: async () => sampleSession,
      revokeSession,
      allowedEmailsRaw: "founder1@company.in,founder2@company.in",
    });

    expect(result).toEqual(sampleSession);
    expect(revokeSession).not.toHaveBeenCalled();
  });

  it("revokes and returns null when founder email is removed from ALLOWED_EMAILS (TC-F13-04)", async () => {
    const revokeSession = vi.fn().mockResolvedValue(undefined);

    const result = await resolveFounderSession({
      hasCookie: true,
      readSession: async () => sampleSession,
      revokeSession,
      allowedEmailsRaw: "founder2@company.in",
    });

    expect(result).toBeNull();
    expect(revokeSession).toHaveBeenCalledTimes(1);
  });
});
