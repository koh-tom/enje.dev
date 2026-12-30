import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/visits/route";
import { ApiError } from "@/lib/api";

const { getVisits, countVisit } = vi.hoisted(() => ({
  getVisits: vi.fn(),
  countVisit: vi.fn(),
}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": "198.51.100.1" }),
}));
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  getVisits,
  countVisit,
}));

const summary = { total: 10, today: 2, yesterday: 3 };

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

function visit(headers: Record<string, string> = {}) {
  return new Request("https://enje.dev/api/visits", {
    method: "POST",
    headers: {
      "user-agent": BROWSER_UA,
      "sec-fetch-site": "same-origin",
      ...headers,
    },
  });
}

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
    const response = await POST(visit());
    expect(response.status).toBe(201);
    expect(countVisit).toHaveBeenCalledWith({ clientIp: "198.51.100.1" });
  });

  it("Rails に届かなければ 503", async () => {
    getVisits.mockRejectedValue(new Error("down"));
    countVisit.mockRejectedValue(new Error("down"));
    expect((await GET()).status).toBe(503);
    expect((await POST(visit())).status).toBe(503);
  });

  it("クローラーからの POST は数えず、いまの数を返す", async () => {
    getVisits.mockResolvedValue(summary);
    const response = await POST(
      visit({ "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1)" }),
    );
    expect(response.status).toBe(200);
    expect(countVisit).not.toHaveBeenCalled();
    expect(await response.json()).toEqual({ data: summary });
  });

  it("ほかのサイトからの POST は数えない", async () => {
    getVisits.mockResolvedValue(summary);
    const response = await POST(visit({ "sec-fetch-site": "cross-site" }));
    expect(response.status).toBe(200);
    expect(countVisit).not.toHaveBeenCalled();
  });

  it("Rails に秘密を断られたら 503 にし、設定を確かめるようログに出す", async () => {
    countVisit.mockRejectedValue(new ApiError(403, "forbidden", "x"));
    const response = await POST(visit());
    expect(response.status).toBe(503);
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining("FRONTEND_API_SECRET"),
    );
  });
});
