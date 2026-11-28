import { describe, expect, it, vi } from "vitest";
import { createFieldSchema, fieldKeySchema } from "@/lib/fields";

const mockLimit = vi.fn();

vi.mock("@/server/auth-session", () => ({
  getFounderSession: vi.fn().mockResolvedValue({
    user: { id: "u1", email: "f@co.in", name: "Founder" },
    session: { id: "s1", userId: "u1", expiresAt: new Date() },
  }),
  requireFounderSession: vi.fn(),
}));

vi.mock("@/db", () => ({
  db: {
    select: () => ({
      from: () => ({
        where: () => ({
          limit: mockLimit,
        }),
      }),
    }),
  },
  withTransaction: vi.fn(),
}));

describe("field validation (TC-F09-02)", () => {
  it("rejects invalid field keys such as 'Deposit Amount'", () => {
    expect(fieldKeySchema.safeParse("Deposit Amount").success).toBe(false);
    expect(fieldKeySchema.safeParse("123_abc").success).toBe(false);
    expect(fieldKeySchema.safeParse("a").success).toBe(false);
    expect(fieldKeySchema.safeParse("deposit-amount").success).toBe(false);
  });

  it("accepts valid snake_case keys", () => {
    const parsed = createFieldSchema.safeParse({
      key: "deposit_amount",
      label: "Deposit Amount",
      type: "currency_inr",
      required: true,
      defaultValue: "25000",
    });
    expect(parsed.success).toBe(true);
  });
});

describe("system field protections in DAL", () => {
  it("refuses archiving a system field", async () => {
    mockLimit.mockResolvedValueOnce([
      {
        id: "11111111-1111-4111-8111-111111111111",
        key: "client_name",
        label: "Client Name",
        type: "text",
        required: true,
        defaultValue: null,
        system: true,
        sort: 10,
        archivedAt: null,
      },
    ]);
    const { archiveField } = await import("@/server/dal/fields");
    await expect(
      archiveField({
        id: "11111111-1111-4111-8111-111111111111",
        archived: true,
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("refuses changing type on a system field", async () => {
    mockLimit.mockResolvedValueOnce([
      {
        id: "11111111-1111-4111-8111-111111111111",
        key: "client_name",
        label: "Client Name",
        type: "text",
        required: true,
        defaultValue: null,
        system: true,
        sort: 10,
        archivedAt: null,
      },
    ]);
    const { updateField } = await import("@/server/dal/fields");
    await expect(
      updateField({
        id: "11111111-1111-4111-8111-111111111111",
        label: "Client Name",
        type: "number",
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});
