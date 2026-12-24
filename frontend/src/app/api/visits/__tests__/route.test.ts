import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/visits/route";

const { getVisits, countVisit } = vi.hoisted(() => ({
  getVisits: vi.fn(),
  countVisit: vi.fn(),
}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": "198.51.100.1" }),
}));
vi.mock("@/lib/api", () => ({ getVisits, countVisit }));

const summary = { total: 10, today: 2, yesterday: 3 };

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  getVisits.mockReset();
  countVisit.mockReset();
});

describe("/api/visits", () => {
  it("GET は数を返し、キャッシュさせない", async () => {
    getVisits.mockResolvedValue(summary);
    const response = await GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ data: summary });
  });

  it("POST は利用者の IP を付けて数え、201 を返す", async () => {
    countVisit.mockResolvedValue(summary);
    const response = await POST();
    expect(response.status).toBe(201);
    expect(countVisit).toHaveBeenCalledWith({ clientIp: "198.51.100.1" });
  });

  it("Rails に届かなければ 503", async () => {
    getVisits.mockRejectedValue(new Error("down"));
    countVisit.mockRejectedValue(new Error("down"));
    expect((await GET()).status).toBe(503);
    expect((await POST()).status).toBe(503);
  });
});
