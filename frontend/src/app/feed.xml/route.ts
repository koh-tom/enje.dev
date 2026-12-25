import { unstable_rethrow } from "next/navigation";
import { getPosts } from "@/lib/api";
import { buildRssFeed } from "@/lib/feed";
import { SITE } from "@/lib/seo";

export const revalidate = 3600;

/** RSS フィード。新しい記事 20 件 */
export async function GET() {
  try {
    const { data } = await getPosts({ per: 20 });
    return new Response(
      buildRssFeed(
        { title: SITE.title, description: SITE.description, url: SITE.url },
        data,
      ),
      { headers: { "content-type": "application/rss+xml; charset=utf-8" } },
    );
  } catch (error) {
    // 空のフィードを返すと記事が消えたように見えるので、取り直してもらう
    unstable_rethrow(error);
    console.error(error);
    return new Response(
      "記事を取得できません。時間をおいて再度お試しください。",
      {
        status: 503,
        headers: { "retry-after": "600", "cache-control": "no-store" },
      },
    );
  }
}
