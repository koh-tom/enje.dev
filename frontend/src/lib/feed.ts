import type { PostSummary } from "@/types/content";

type FeedSite = {
  title: string;
  description: string;
  url: string;
};

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** RSS 2.0 の日付（RFC 822） */
function rfc822(value: string) {
  return new Date(value).toUTCString();
}

/**
 * 記事一覧から RSS 2.0 のフィードを作る。公開日時のある公開記事だけを並べる
 */
export function buildRssFeed(site: FeedSite, posts: PostSummary[]): string {
  const published = posts.filter(
    (post) => post.status === "published" && post.published_at,
  );
  const items = published.map((post) => {
    const link = `${site.url}/blog/${encodeURIComponent(post.slug)}`;
    const categories = post.tags
      .map((tag) => `      <category>${escapeXml(tag.name)}</category>`)
      .join("\n");
    return [
      "    <item>",
      `      <title>${escapeXml(post.title)}</title>`,
      `      <link>${link}</link>`,
      `      <guid isPermaLink="true">${link}</guid>`,
      `      <pubDate>${rfc822(post.published_at as string)}</pubDate>`,
      `      <description>${escapeXml(post.excerpt)}</description>`,
      ...(categories ? [categories] : []),
      "    </item>",
    ].join("\n");
  });
  const lastBuild = published[0]?.published_at;

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeXml(site.title)}</title>`,
    `    <link>${site.url}</link>`,
    `    <description>${escapeXml(site.description)}</description>`,
    "    <language>ja</language>",
    `    <atom:link href="${site.url}/feed.xml" rel="self" type="application/rss+xml" />`,
    ...(lastBuild
      ? [`    <lastBuildDate>${rfc822(lastBuild)}</lastBuildDate>`]
      : []),
    ...items,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}
