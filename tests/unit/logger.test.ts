import { describe, expect, it, vi } from "vitest";
import { formatLogEntry, logger, redactString } from "@/lib/logger";

describe("redactString", () => {
  it("redacts email addresses and bearer tokens", () => {
    expect(redactString("Failed for alice@example.com with Bearer secret_abc123")).toBe(
      "Failed for [REDACTED] with Bearer [REDACTED]",
    );
  });
});

describe("formatLogEntry", () => {
  it("keeps operational IDs while redacting PII, PINs, tokens, and secrets", () => {
    const raw = formatLogEntry("info", "Portal PIN verified", {
      clientId: "uuid-123",
      userId: "user-456",
      portalPin: "123456",
      portalToken: "super-secret-token",
      email: "client@acme.com",
      phone: "+919876543210",
      name: "Acme Corp",
      nested: {
        typed_name: "John Doe",
        documentId: "doc-789",
      },
    });

    const parsed = JSON.parse(raw) as {
      level: string;
      msg: string;
      meta: Record<string, unknown>;
    };

    expect(parsed.level).toBe("info");
    expect(parsed.msg).toBe("Portal PIN verified");
    expect(parsed.meta.clientId).toBe("uuid-123");
    expect(parsed.meta.userId).toBe("user-456");
    expect(parsed.meta.portalPin).toBe("[REDACTED]");
    expect(parsed.meta.portalToken).toBe("[REDACTED]");
    expect(parsed.meta.email).toBe("[REDACTED]");
    expect(parsed.meta.phone).toBe("[REDACTED]");
    expect(parsed.meta.name).toBe("[REDACTED]");
    expect(parsed.meta.nested).toEqual({
      typed_name: "[REDACTED]",
      documentId: "doc-789",
    });
  });

  it("redacts PII inside Error messages", () => {
    const raw = formatLogEntry("error", "Auth failed", {
      err: new Error("User bob@evil.org rejected"),
    });
    expect(raw).not.toContain("bob@evil.org");
    expect(raw).toContain("[REDACTED]");
  });
});

describe("logger", () => {
  it("writes structured JSON via console methods", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    logger.error("Action failed", { action: "clients.create", email: "a@b.com" });
    expect(spy).toHaveBeenCalledTimes(1);
    const logged = spy.mock.calls[0]?.[0];
    expect(typeof logged).toBe("string");
    expect(logged).toContain('"action":"clients.create"');
    expect(logged).not.toContain("a@b.com");
    spy.mockRestore();
  });
});
