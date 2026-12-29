import type { MetadataRoute } from "next";
import { unstable_rethrow } from "next/navigation";
import { getPosts, getProjects } from "@/lib/api";
import { SITE } from "@/lib/seo";

const staticRoutes = [
  "",
  "/blog",
  "/portfolio",
  "/gallery",
  "/about",
  "/contact",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let content: MetadataRoute.Sitemap = [];
  try {
    content = await contentEntries();
  } catch (error) {
    // API に届かなくても、固定ページだけのサイトマップは正しいので 500 にしない。
    // ビルド中の「アクセス時の描画に回す」合図（Next.js の内部エラー）は握りつぶさない
    unstable_rethrow(error);
    console.error(error);
  }

  // 固定ページの更新日は、中身の一覧が変わった日（いちばん新しい記事や制作物の更新日）にする。
  // 生成した時刻を入れると毎回「更新された」と嘘をつくことになるので、分からないページには付けない
  const newest = (prefix: string) =>
    latest(content.filter((e) => e.url.startsWith(`${SITE.url}${prefix}`)));
  const lastModifiedOf: Record<string, Date | undefined> = {
    "": latest(content),
    "/blog": newest("/blog/"),
    "/portfolio": newest("/portfolio/"),
  };

  const fixed: MetadataRoute.Sitemap = staticRoutes.map((path) => {
    const lastModified = lastModifiedOf[path];
    return {
      url: `${SITE.url}${path}`,
      ...(lastModified ? { lastModified } : {}),
      changeFrequency: "weekly",
      priority: path === "" ? 1 : 0.8,
    };
  });
  return [...fixed, ...content];
}

function latest(entries: MetadataRoute.Sitemap): Date | undefined {
  const times = entries
    .map((e) => (e.lastModified ? new Date(e.lastModified).getTime() : NaN))
    .filter((t) => !Number.isNaN(t));
  return times.length > 0 ? new Date(Math.max(...times)) : undefined;
}

/** 記事と制作物の URL。Rails から取る */
async function contentEntries(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];
  // 記事は全ページ分をたどる
  let page = 1;
  let totalPages = 1;
  do {
    const { data, meta } = await getPosts({ page, per: 100 });
    totalPages = meta.total_pages;
    for (const post of data) {
      if (post.status !== "published") continue;
      entries.push({
        url: `${SITE.url}/blog/${post.slug}`,
        lastModified: new Date(post.updated_at),
        changeFrequency: "monthly",
        priority: 0.6,
      });
    }
    page += 1;
  } while (page <= totalPages);

  for (const project of await getProjects()) {
    if (project.status !== "published") continue;
    entries.push({
      url: `${SITE.url}/portfolio/${project.slug}`,
      lastModified: new Date(project.updated_at),
      changeFrequency: "monthly",
      priority: 0.6,
    });
  }

  return entries;
}
