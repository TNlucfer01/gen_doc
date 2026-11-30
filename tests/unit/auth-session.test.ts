import { describe, expect, it, vi } from "vitest";
import { neonFetchWithRetry } from "@/db";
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

  it("retries readSession once on transient error and recovers cleanly", async () => {
    const readSession = vi
      .fn()
      .mockRejectedValueOnce(new Error("Failed to get session"))
      .mockResolvedValueOnce(sampleSession);
    const revokeSession = vi.fn();

    const result = await resolveFounderSession({
      hasCookie: true,
      readSession,
      revokeSession,
      allowedEmailsRaw: "founder1@company.in",
    });

    expect(result).toEqual(sampleSession);
    expect(readSession).toHaveBeenCalledTimes(2);
    expect(revokeSession).not.toHaveBeenCalled();
  });

  it("returns null safely if readSession fails persistently after retry", async () => {
    const readSession = vi.fn().mockRejectedValue(new Error("Failed to get session"));
    const revokeSession = vi.fn();

    const result = await resolveFounderSession({
      hasCookie: true,
      readSession,
      revokeSession,
      allowedEmailsRaw: "founder1@company.in",
    });

    expect(result).toBeNull();
    expect(readSession).toHaveBeenCalledTimes(2);
  });
});

describe("neonFetchWithRetry", () => {
  it("retries transient TypeError / 503 gateway errors and does not retry 400 SQL errors", async () => {
    const transientFetch = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new TypeError("fetch failed"))
      .mockResolvedValueOnce(new Response("upstream unavailable", { status: 503 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200 }));

    const okRes = await neonFetchWithRetry("https://db.neon.tech/sql", undefined, transientFetch);
    expect(okRes.status).toBe(200);
    expect(transientFetch).toHaveBeenCalledTimes(3);

    const sqlErrorFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response("bad sql", { status: 400 }));
    const errRes = await neonFetchWithRetry("https://db.neon.tech/sql", undefined, sqlErrorFetch);
    expect(errRes.status).toBe(400);
    expect(sqlErrorFetch).toHaveBeenCalledTimes(1);
  });
});
