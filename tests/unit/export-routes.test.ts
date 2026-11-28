// @vitest-environment node

import type { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getFounderSessionMock = vi.fn();

vi.mock("@/server/auth-session", () => ({
  getFounderSession: (...args: unknown[]) => getFounderSessionMock(...args),
}));

vi.mock("@/server/dal/documents", () => ({
  getClientDocumentWorkspace: vi.fn(),
}));

vi.mock("@/server/dal/activity", () => ({
  logActivity: vi.fn(),
}));

describe("Export route handlers security (TC-F10-06)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 JSON when requesting PDF export without a founder session", async () => {
    getFounderSessionMock.mockResolvedValue(null);
    const { GET } = await import("@/app/api/documents/[id]/pdf/route");

    const response = await GET({} as NextRequest, {
      params: Promise.resolve({ id: "11111111-1111-4111-8111-111111111111" }),
    });

    expect(response.status).toBe(401);
    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe("UNAUTHENTICATED");
  });

  it("returns 401 JSON when requesting DOCX export without a founder session", async () => {
    getFounderSessionMock.mockResolvedValue(null);
    const { GET } = await import("@/app/api/documents/[id]/docx/route");

    const response = await GET({} as NextRequest, {
      params: Promise.resolve({ id: "11111111-1111-4111-8111-111111111111" }),
    });

    expect(response.status).toBe(401);
    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe("UNAUTHENTICATED");
  });
});
