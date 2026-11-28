import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { DalError, requireDalFounderSession, toActionError } from "@/server/dal/_auth";
import { toClientDetailDto } from "@/server/dal/dto";

vi.mock("@/server/auth-session", () => ({
  getFounderSession: vi.fn().mockResolvedValue(null),
  requireFounderSession: vi.fn(),
}));

describe("DAL authorization guard", () => {
  it("refuses with UNAUTHENTICATED when no founder session is present", async () => {
    await expect(requireDalFounderSession(async () => null)).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
      message: "Founder sign-in required.",
    });
  });

  it("refuses listClientActivity when unauthenticated before touching DB", async () => {
    const { listClientActivity } = await import("@/server/dal/activity");
    await expect(listClientActivity("00000000-0000-0000-0000-000000000001")).rejects.toThrow(
      DalError,
    );
  });
});

describe("DAL DTO mappers and error handling", () => {
  it("never includes portalPinHash or lock counters in ClientDetailDto", () => {
    const now = new Date("2026-12-01T10:00:00Z");
    const dto = toClientDetailDto({
      id: "client-1",
      status: "onboarding",
      saidYesAt: now,
      startDate: "2026-12-01",
      fieldValues: { client_name: "Acme", project_name: "Portal" },
      clientName: "Acme",
      projectName: "Portal",
      portalToken: "tok_abc",
      portalPinHash: "scrypt$secret_hash",
      portalEnabled: true,
      pinFailedCount: 3,
      pinLockedUntil: now,
      createdBy: "user-1",
      archivedAt: null,
      createdAt: now,
      updatedAt: now,
    });

    expect(dto.clientName).toBe("Acme");
    expect("portalPinHash" in dto).toBe(false);
    expect("pinFailedCount" in dto).toBe(false);
    expect("pinLockedUntil" in dto).toBe(false);
  });

  it("maps ZodError into fieldErrors without leaking internal stack traces", () => {
    const parsed = z.object({ key: z.string().min(3) }).safeParse({ key: "a" });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const result = toActionError(parsed.error, "fields.create");
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe("VALIDATION");
        expect(result.error.fieldErrors?.key?.length).toBeGreaterThan(0);
      }
    }
  });
});
