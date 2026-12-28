import { expect, test } from "@playwright/test";

test("トップページが表示される", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/enje\.dev/);
  await expect(page.getByRole("main")).toBeVisible();
});

test("記事一覧から記事詳細へ遷移できる", async ({ page }) => {
  await page.goto("/blog");
  await page
    .getByRole("link", { name: /FPGA で L チカするまで/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/blog\/hello-fpga$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "FPGA で L チカするまで",
  );
});

test("存在しない記事は 404", async ({ page }) => {
  const response = await page.goto("/blog/no-such-post");
  expect(response?.status()).toBe(404);
});

test("プロジェクト一覧が表示される", async ({ page }) => {
  await page.goto("/portfolio");
  await expect(
    page.getByRole("link", { name: /enje\.dev/ }).first(),
  ).toBeVisible();
});

test("再検証ルートは秘密が違えば 401", async ({ request }) => {
  const response = await request.post("/api/revalidate", {
    headers: { "x-revalidate-secret": "wrong" },
    data: { tags: ["posts"] },
  });
  expect(response.status()).toBe(401);
});

test("フッターの来場者カウンターは同じブラウザで再読み込みしても数え直さない", async ({
  page,
}) => {
  // 総数は並列に動くほかのテストでも増えるので、数で比べず送ったリクエストで確かめる
  const visitRequest = () =>
    page.waitForRequest((req) => req.url().endsWith("/api/visits"));

  const first = visitRequest();
  await page.goto("/");
  const counted = await first;
  expect(counted.method()).toBe("POST");
  // 201 は数えた、200 はクローラーなどとみなして数えなかった
  expect((await counted.response())?.status()).toBe(201);
  await expect(page.getByText(/^来場者数 \d+ 人/)).toBeAttached();

  const second = visitRequest();
  await page.reload();
  expect((await second).method()).toBe("GET");
  await expect(page.getByText(/^来場者数 \d+ 人/)).toBeAttached();
});

test("RSS フィードを配信する", async ({ request }) => {
  const response = await request.get("/feed.xml");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("application/rss+xml");
  const xml = await response.text();
  expect(xml).toContain('<rss version="2.0"');
  expect(xml).toContain("/blog/hello-fpga</link>");
});

test("スマホ幅で長いコードがあっても記事ページは横に広がらない", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/blog/hello-fpga");
  await expect(page.locator("pre.highlight")).toBeVisible();
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(390);
});

test("記事のコードブロックはボタンでコピーできる", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/blog/hello-fpga");
  const button = page.getByRole("button", { name: "コピー" });
  await button.click();
  await expect(button).toHaveText("コピーしました");
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain("module blink");
});

test("主要ページでコンソールにエラーが出ない", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  for (const path of [
    "/",
    "/about",
    "/blog",
    "/blog/hello-fpga",
    "/portfolio",
    "/contact",
  ]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
  }
  expect(errors).toEqual([]);
});
