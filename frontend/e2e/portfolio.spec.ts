import { expect, test } from "@playwright/test";

test("制作物の一覧から詳細へ移り、外部リンクは新しいタブで安全に開く", async ({
  page,
}) => {
  await page.goto("/portfolio");
  await page
    .getByRole("main")
    .getByRole("link", { name: /enje\.dev/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/portfolio\/enje-dev$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "enje.dev" }),
  ).toBeVisible();

  const github = page.getByRole("main").getByRole("link", { name: /GitHub/ });
  await expect(github).toHaveAttribute(
    "href",
    "https://github.com/koh-tom/enje.dev",
  );
  await expect(github).toHaveAttribute("target", "_blank");
  await expect(github).toHaveAttribute("rel", /noopener/);
});
