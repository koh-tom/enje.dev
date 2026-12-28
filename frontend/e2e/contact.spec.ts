import { expect, test } from "@playwright/test";

test("お問い合わせは空のまま送ると項目ごとに理由を出し、入力した値を残す", async ({
  page,
}) => {
  await page.goto("/contact");
  await page.getByLabel("お名前").fill("テスト");
  await page.getByRole("button", { name: "送信する" }).click();

  await expect(page.getByText("件名を入力してください")).toBeVisible();
  await expect(page.getByText("本文を入力してください")).toBeVisible();
  await expect(page.getByLabel("件名")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByLabel("お名前")).toHaveValue("テスト");
});

test("お問い合わせは正しく埋めれば送れる", async ({ page }) => {
  await page.goto("/contact");
  await page.getByLabel("お名前").fill("テスト");
  await page.getByLabel("メールアドレス").fill("test@example.com");
  await page.getByLabel("件名").fill("E2E の確認");
  await page.getByLabel("本文").fill("フォームから送れるかを確かめています。");
  await page.getByRole("button", { name: "送信する" }).click();

  await expect(page.getByRole("status")).toContainText("送信しました。");
});
