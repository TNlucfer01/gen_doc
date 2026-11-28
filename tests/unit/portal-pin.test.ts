import { describe, expect, it } from "vitest";
import {
  generatePortalPin,
  generatePortalToken,
  hashPortalPin,
  verifyPortalPin,
} from "@/lib/portal-pin";

describe("portal token & PIN security (T-M2-10)", () => {
  it("generates base64url tokens from 32 random bytes and 6-digit PINs", () => {
    const token = generatePortalToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);

    const pin = generatePortalPin();
    expect(pin).toMatch(/^\d{6}$/);
  });

  it("hashes and verifies PINs with salted scrypt and constant-time comparison", async () => {
    const hash1 = await hashPortalPin("123456");
    const hash2 = await hashPortalPin("123456");

    expect(hash1).toMatch(/^scrypt:[0-9a-f]{32}:[0-9a-f]{128}$/);
    expect(hash1).not.toBe(hash2);
    expect(hash1).not.toContain("123456");

    await expect(verifyPortalPin("123456", hash1)).resolves.toBe(true);
    await expect(verifyPortalPin("654321", hash1)).resolves.toBe(false);
    await expect(verifyPortalPin("12", hash1)).resolves.toBe(false);
    await expect(verifyPortalPin("123456", "invalid-hash")).resolves.toBe(false);
  });
});
