import { describe, expect, it } from "vitest";
import { buildRssFeed } from "@/lib/feed";
import type { PostSummary } from "@/types/content";

const site = {
  title: "enje.dev",
  description: "説明",
  url: "https://enje.dev",
};

const post = (overrides: Partial<PostSummary>): PostSummary => ({
  slug: "hello",
  title: "こんにちは",
  excerpt: "抜粋",
  reading_time: 1,
  cover_image: null,
  status: "published",
  published_at: "2026-12-24T12:00:00+09:00",
  updated_at: "2026-12-24T12:00:00+09:00",
  tags: [{ slug: "ruby", name: "Ruby" }],
  ...overrides,
});

describe("buildRssFeed", () => {
  it("公開記事を item にし、リンク・日付・タグを入れる", () => {
    const xml = buildRssFeed(site, [post({})]);
    expect(xml).toContain("<link>https://enje.dev/blog/hello</link>");
    expect(xml).toContain(
      '<guid isPermaLink="true">https://enje.dev/blog/hello</guid>',
    );
    expect(xml).toContain("<pubDate>Thu, 24 Dec 2026 03:00:00 GMT</pubDate>");
    expect(xml).toContain("<category>Ruby</category>");
    expect(xml).toContain(
      "<lastBuildDate>Thu, 24 Dec 2026 03:00:00 GMT</lastBuildDate>",
    );
  });

  it("下書きと公開日時の無い記事は入れない", () => {
    const xml = buildRssFeed(site, [
      post({ slug: "draft", status: "draft" }),
      post({ slug: "nodate", published_at: null }),
    ]);
    expect(xml).not.toContain("<item>");
    expect(xml).not.toContain("<lastBuildDate>");
  });

  it("XML の特殊文字をエスケープし、正しい XML になる", () => {
    const xml = buildRssFeed(site, [
      post({ title: "A & B <C> \"D\" 'E'", excerpt: "<script>" }),
    ]);
    expect(xml).toContain(
      "<title>A &amp; B &lt;C&gt; &quot;D&quot; &apos;E&apos;</title>",
    );
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    expect(doc.getElementsByTagName("parsererror")).toHaveLength(0);
    expect(doc.getElementsByTagName("item")).toHaveLength(1);
  });
});
