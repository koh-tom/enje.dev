import { expect, test } from "@playwright/test";

test("記事一覧はタグで絞り込める", async ({ page }) => {
  await page.goto("/blog");
  const list = page.getByRole("main");
  await expect(
    list.getByRole("link", { name: "FPGA で L チカするまで" }),
  ).toBeVisible();
  await expect(
    list.getByRole("link", { name: "Rails を API モードで使う" }),
  ).toBeVisible();

  await page.getByRole("link", { name: /^Ruby/ }).first().click();
  await expect(page).toHaveURL(/\/blog\?tag=ruby$/);
  await expect(
    page.getByRole("link", { name: /^Ruby/ }).first(),
  ).toHaveAttribute("aria-current", "true");
  await expect(
    list.getByRole("link", { name: "Rails を API モードで使う" }),
  ).toBeVisible();
  await expect(
    list.getByRole("link", { name: "FPGA で L チカするまで" }),
  ).toHaveCount(0);
});

test("記事一覧から RSS フィードへ移れる", async ({ page }) => {
  await page.goto("/blog");
  const href = await page
    .getByRole("link", { name: "RSS で購読する" })
    .getAttribute("href");
  expect(href).toBe("/feed.xml");
});

test("記事ページの目次は見出しへ、前後のリンクは隣の記事へ移る", async ({
  page,
}) => {
  await page.goto("/blog/hello-fpga");
  await page
    .getByRole("navigation", { name: "目次" })
    .getByRole("link", { name: "まとめ" })
    .click();
  await expect(page).toHaveURL(/#%E3%81%BE%E3%81%A8%E3%82%81$|#まとめ$/);
  await expect(page.getByRole("heading", { name: "まとめ" })).toBeInViewport();

  await page.getByRole("link", { name: /前の記事/ }).click();
  await expect(page).toHaveURL(/\/blog\/rails-api$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Rails を API モードで使う" }),
  ).toBeVisible();
});
