import { afterEach, describe, expect, it, vi } from "vitest";
import { countVisit, getVisits } from "@/lib/api/visits";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);
afterEach(() => fetchMock.mockReset());

const summary = { total: 10, today: 2, yesterday: 3 };
const ok = (status = 200) =>
  new Response(JSON.stringify({ data: summary }), {
    status,
    headers: { "content-type": "application/json" },
  });

describe("visits", () => {
  it("getVisits はキャッシュせずに取得する", async () => {
    fetchMock.mockResolvedValue(ok());
    await expect(getVisits()).resolves.toEqual(summary);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe("http://localhost:3000/api/v1/visits");
    expect(init.next).toEqual({ tags: [], revalidate: 0 });
  });

  it("countVisit は利用者の IP を付けて POST する", async () => {
    fetchMock.mockResolvedValue(ok(201));
    await expect(countVisit({ clientIp: "198.51.100.1" })).resolves.toEqual(
      summary,
    );
    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe("POST");
    expect(init.headers["x-client-ip"]).toBe("198.51.100.1");
  });

  it("形の違う応答は例外にする", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ data: { total: -1 } }), { status: 200 }),
    );
    await expect(getVisits()).rejects.toThrow();
  });
});
