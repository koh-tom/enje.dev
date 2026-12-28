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
