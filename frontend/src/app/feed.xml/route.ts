import { getPosts } from "@/lib/api";
import { buildRssFeed } from "@/lib/feed";
import { SITE } from "@/lib/seo";

export const revalidate = 3600;

/** RSS フィード。新しい記事 20 件 */
export async function GET() {
  const { data } = await getPosts({ per: 20 });
  return new Response(
    buildRssFeed(
      { title: SITE.title, description: SITE.description, url: SITE.url },
      data,
    ),
    { headers: { "content-type": "application/rss+xml; charset=utf-8" } },
  );
}
