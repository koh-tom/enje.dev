import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// 主要ページを axe で検査する。WCAG 2.2 AA までの規則で、違反が 0 件であること
const pages = [
  "/",
  "/about",
  "/blog",
  "/blog/hello-fpga",
  "/portfolio",
  "/portfolio/enje-dev",
  "/gallery",
  "/contact",
  "/blog/no-such-post",
];

for (const colorScheme of ["light", "dark"] as const) {
  for (const path of pages) {
    test(`${path} にアクセシビリティの違反が無い（${colorScheme}）`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(path);
      // notFound() の 404 は、Next.js がサーバーからは中身の無いエラー用の枠（lang も無い）を返し、
      // ブラウザ側で 404 ページを描く。描き終わって lang が付くのを待ってから検査する
      await expect(page.locator("html")).toHaveAttribute("lang", "ja");
      // next-themes が OS の設定を読んで html に dark を付けるまで待つ
      const html = page.locator("html");
      if (colorScheme === "dark") await expect(html).toHaveClass(/\bdark\b/);
      else await expect(html).not.toHaveClass(/\bdark\b/);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      const summary = results.violations.map(
        (v) =>
          `${v.id}: ${v.help} → ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
      );
      expect(summary).toEqual([]);
      // 規則が当たっていること（何も検査せずに 0 件になっていないこと）
      expect(results.passes.length).toBeGreaterThan(10);
    });
  }
}

// スマホ幅ではメニューの出し方などが変わるので、主なページをもう一度見る
for (const path of ["/", "/blog/hello-fpga", "/contact"]) {
  test(`${path} にスマホ幅でもアクセシビリティの違反が無い`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("lang", "ja");
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });
}
