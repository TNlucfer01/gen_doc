// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createPortalSessionCookieValue,
  verifyPortalSessionCookieValue,
} from "@/lib/portal-cookie";
import { hashPortalPin } from "@/lib/portal-pin";

const selectMock = vi.fn();
const updateMock = vi.fn();
const insertMock = vi.fn();

vi.mock("@/db", () => ({
  db: {
    select: (...args: unknown[]) => selectMock(...args),
    update: (...args: unknown[]) => updateMock(...args),
    insert: (...args: unknown[]) => insertMock(...args),
  },
}));

describe("Client Portal security & PIN lockout (TC-F05-01..05)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("isolates signed cookies strictly per clientId and token (TC-F05-03)", () => {
    const cookieA = createPortalSessionCookieValue("client-a", "token-a-123456");

    expect(verifyPortalSessionCookieValue(cookieA, "client-a", "token-a-123456")).toBe(true);
    expect(verifyPortalSessionCookieValue(cookieA, "client-b", "token-b-123456")).toBe(false);
    expect(verifyPortalSessionCookieValue(cookieA, "client-a", "token-other-123")).toBe(false);
    expect(verifyPortalSessionCookieValue(`${cookieA}tampered`, "client-a", "token-a-123456")).toBe(
      false,
    );
  });

  it("locks portal for 15 minutes after 5 failed attempts and rejects even correct PIN until lock ends (TC-F05-01, TC-F05-02)", async () => {
    const validHash = await hashPortalPin("482910");
    let currentRow = {
      id: "client-1",
      portalToken: "tok-123456789012",
      portalPinHash: validHash,
      portalEnabled: true,
      archivedAt: null,
      pinFailedCount: 0,
      pinLockedUntil: null as Date | null,
    };

    selectMock.mockImplementation(() => ({
      from: () => ({
        where: () => ({
          limit: async () => [currentRow],
        }),
      }),
    }));

    updateMock.mockImplementation(() => ({
      set: (vals: Partial<typeof currentRow>) => ({
        where: async () => {
          currentRow = { ...currentRow, ...vals };
        },
      }),
    }));

    insertMock.mockReturnValue({ values: async () => undefined });

    const { verifyPortalPinAttempt } = await import("@/server/dal/portal");
    const t0 = new Date("2026-12-01T10:00:00.000Z");

    for (let i = 1; i <= 4; i++) {
      const fail = await verifyPortalPinAttempt(currentRow.portalToken, "000000", t0);
      expect(fail.ok).toBe(false);
      if (!fail.ok) {
        expect(fail.reason).toBe("invalid_pin");
        expect(fail.attemptsRemaining).toBe(5 - i);
      }
    }

    // 5th wrong attempt triggers 15-min lock
    const fifth = await verifyPortalPinAttempt(currentRow.portalToken, "000000", t0);
    expect(fifth.ok).toBe(false);
    if (!fifth.ok) {
      expect(fifth.reason).toBe("locked");
      expect(fifth.lockedMinutesLeft).toBe(15);
    }

    // 6th attempt even with CORRECT PIN is refused until lock ends
    const t5MinLater = new Date("2026-12-01T10:05:00.000Z");
    const lockedAttempt = await verifyPortalPinAttempt(
      currentRow.portalToken,
      "482910",
      t5MinLater,
    );
    expect(lockedAttempt.ok).toBe(false);
    if (!lockedAttempt.ok) {
      expect(lockedAttempt.reason).toBe("locked");
      expect(lockedAttempt.lockedMinutesLeft).toBe(10);
    }

    // After 15 min expires, correct PIN succeeds and resets counters
    const tAfterLock = new Date("2026-12-01T10:15:01.000Z");
    const unlocked = await verifyPortalPinAttempt(currentRow.portalToken, "482910", tAfterLock);
    expect(unlocked).toEqual({
      ok: true,
      clientId: "client-1",
      token: "tok-123456789012",
    });
    expect(currentRow.pinFailedCount).toBe(0);
    expect(currentRow.pinLockedUntil).toBeNull();
  }, 15_000);

  it("refuses hidden document access and disabled portals cleanly (TC-F05-04, TC-F05-05)", async () => {
    selectMock.mockImplementation(() => ({
      from: () => ({
        where: () => ({
          limit: async () => [],
        }),
        limit: async () => [],
      }),
    }));

    const { getPortalGateByToken, loadPortalDocument } = await import("@/server/dal/portal");
    await expect(getPortalGateByToken("tok-disabled-1234")).resolves.toBeNull();
    await expect(
      loadPortalDocument("tok-valid-123456", "11111111-1111-4111-8111-111111111111"),
    ).resolves.toBeNull();
  });
});
