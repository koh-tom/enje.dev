import { expect, test } from "@playwright/test";

test("テーマの切り替えは再読み込みしても保たれる", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const html = page.locator("html");
  await expect(html).not.toHaveClass(/\bdark\b/);

  await page.getByRole("button", { name: "ダークモードにする" }).click();
  await expect(html).toHaveClass(/\bdark\b/);
  await expect(
    page.getByRole("button", { name: "ライトモードにする" }),
  ).toBeVisible();

  await page.reload();
  await expect(html).toHaveClass(/\bdark\b/);
});
