import { expect, test } from "@playwright/test";

// 写真の中身はオーナーが差し替えるので、特定の写真の名前には頼らない
test("ギャラリーは場所で絞り込め、詳細を開いて Esc で閉じるとカードにフォーカスが戻る", async ({
  page,
}) => {
  await page.goto("/gallery");
  const count = page.getByText(/^\d+ 件$/);
  const total = Number((await count.textContent())?.match(/\d+/)?.[0]);
  test.skip(total === 0, "写真がまだ無い");

  // 写真のカード（絞り込みのボタンも li の中にあるので、画像を含むボタンで見分ける）
  const cards = page
    .getByRole("main")
    .getByRole("button")
    .filter({ has: page.getByRole("img") });
  const firstLocation = page.locator("aside li button").first();
  await firstLocation.click();
  await expect(firstLocation).toHaveAttribute("aria-pressed", "true");
  const filtered = Number((await count.textContent())?.match(/\d+/)?.[0]);
  expect(filtered).toBeGreaterThan(0);
  expect(filtered).toBeLessThanOrEqual(total);
  await firstLocation.click();
  await expect(count).toHaveText(`${total} 件`);

  const card = cards.first();
  await card.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("heading", { level: 2 })).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(card).toBeFocused();
});
