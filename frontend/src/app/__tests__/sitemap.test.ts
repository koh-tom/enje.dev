import { beforeEach, describe, expect, it, vi } from "vitest";
import sitemap from "@/app/sitemap";

const { getPosts, getProjects } = vi.hoisted(() => ({
  getPosts: vi.fn(),
  getProjects: vi.fn(),
}));
vi.mock("@/lib/api", () => ({ getPosts, getProjects }));

const post = (slug: string, updated_at: string, status = "published") => ({
  slug,
  updated_at,
  status,
});

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  getPosts.mockReset();
  getProjects.mockReset();
});

const find = (entries: Awaited<ReturnType<typeof sitemap>>, path: string) =>
  entries.find((e) => e.url === `https://enje.dev${path}`);

describe("sitemap", () => {
  it("公開した記事と制作物だけを載せ、固定ページの更新日はいちばん新しい中身の日にする", async () => {
    getPosts.mockResolvedValue({
      data: [
        post("new", "2026-12-20T00:00:00Z"),
        post("old", "2026-11-01T00:00:00Z"),
        post("draft", "2026-12-25T00:00:00Z", "draft"),
      ],
      meta: { page: 1, per: 100, total: 3, total_pages: 1 },
    });
    getProjects.mockResolvedValue([post("tool", "2026-12-22T00:00:00Z")]);

    const entries = await sitemap();

    expect(find(entries, "/blog/new")).toBeDefined();
    expect(find(entries, "/blog/draft")).toBeUndefined();
    expect(find(entries, "/blog")?.lastModified).toEqual(
      new Date("2026-12-20T00:00:00Z"),
    );
    expect(find(entries, "/portfolio")?.lastModified).toEqual(
      new Date("2026-12-22T00:00:00Z"),
    );
    expect(find(entries, "")?.lastModified).toEqual(
      new Date("2026-12-22T00:00:00Z"),
    );
    expect(find(entries, "/about")?.lastModified).toBeUndefined();
  });

  it("記事が複数ページあれば全部たどる", async () => {
    getPosts
      .mockResolvedValueOnce({
        data: [post("a", "2026-12-01T00:00:00Z")],
        meta: { page: 1, per: 100, total: 2, total_pages: 2 },
      })
      .mockResolvedValueOnce({
        data: [post("b", "2026-12-02T00:00:00Z")],
        meta: { page: 2, per: 100, total: 2, total_pages: 2 },
      });
    getProjects.mockResolvedValue([]);

    const entries = await sitemap();
    expect(find(entries, "/blog/a")).toBeDefined();
    expect(find(entries, "/blog/b")).toBeDefined();
    expect(getPosts).toHaveBeenCalledWith({ page: 2, per: 100 });
  });

  it("API に届かなければ固定ページだけを、更新日なしで返す", async () => {
    getPosts.mockRejectedValue(new Error("down"));
    const entries = await sitemap();
    expect(entries.map((e) => e.url)).toEqual([
      "https://enje.dev",
      "https://enje.dev/blog",
      "https://enje.dev/portfolio",
      "https://enje.dev/gallery",
      "https://enje.dev/about",
      "https://enje.dev/contact",
    ]);
    expect(entries.every((e) => e.lastModified === undefined)).toBe(true);
  });
});
