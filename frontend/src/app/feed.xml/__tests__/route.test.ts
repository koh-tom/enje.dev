import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/feed.xml/route";

const { getPosts } = vi.hoisted(() => ({ getPosts: vi.fn() }));
vi.mock("@/lib/api", () => ({ getPosts }));

beforeEach(() => {
  getPosts.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("/feed.xml", () => {
  it("新しい記事 20 件を RSS で返す", async () => {
    getPosts.mockResolvedValue({ data: [], meta: {} });
    const response = await GET();
    expect(getPosts).toHaveBeenCalledWith({ per: 20 });
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain(
      "application/rss+xml",
    );
  });

  it("API に届かなければ 503 と Retry-After を返す", async () => {
    getPosts.mockRejectedValue(new Error("down"));
    const response = await GET();
    expect(response.status).toBe(503);
    expect(response.headers.get("retry-after")).toBe("600");
  });
});
