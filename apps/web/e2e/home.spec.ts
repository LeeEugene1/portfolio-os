import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("**/api/geeknews", async (route) => {
    await route.fulfill({
      contentType: "application/json",
      json: {
        items: [
          {
            id: "geeknews-e2e-1",
            publishedAt: "2026-08-03T00:00:00+09:00",
            title: "Playwright UI mode updates",
            url: "https://news.hada.io/topic?id=100",
          },
          {
            id: "geeknews-e2e-2",
            publishedAt: "2026-08-02T00:00:00+09:00",
            title: "Frontend performance notes",
            url: "https://news.hada.io/topic?id=101",
          },
        ],
      },
    });
  });
});

test("renders the portfolio OS home screen", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("Portfolio OS");
  await expect(
    page.getByRole("main", { name: "Portfolio OS desktop" }),
  ).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Portfolio" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Open Store" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Open Calculator" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Open Pomodoro" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Open Blog" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Open GeekNews" })).toBeVisible();
  await expect(
    page.getByRole("complementary", { name: "GeekNews updates" }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Running applications" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Dock Portfolio: focus" }),
  ).toBeVisible();
});

test("opens Blog inside the desktop window system", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "Open Blog" }).click();

  const blogWindow = page.getByRole("dialog", { name: "Blog" });

  await expect(blogWindow).toBeVisible();
  await expect(blogWindow.locator('iframe[title="Dubaiyu Tistory blog"]')).toHaveAttribute(
    "src",
    "https://dubaiyu.tistory.com/",
  );
});

test("links GeekNews popup items directly to their source pages", async ({
  page,
}) => {
  await page.goto("/");

  await expect(
    page.getByRole("link", {
      name: "Open GeekNews item: Playwright UI mode updates",
    }),
  ).toHaveAttribute(
    "href",
    "https://news.hada.io/topic?id=100",
  );
});

test("opens Pomodoro and starts a selected todo", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "Open Pomodoro" }).click();
  await expect(page.getByRole("dialog", { name: "Pomodoro" })).toBeVisible();

  await page.getByRole("textbox", { name: "Todo" }).fill("Review portfolio");
  await page.getByRole("button", { name: "Add" }).click();
  await expect(
    page.getByRole("button", { name: "Review portfolio 0 pomo" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
});

test("minimizes and restores windows from the dock", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "Open Store" }).click();
  await expect(page.getByRole("dialog", { name: "Store" })).toBeVisible();

  await page.getByRole("button", { name: "Minimize Store" }).click();
  await expect(page.getByRole("dialog", { name: "Store" })).toBeHidden();

  await page.getByRole("button", { name: "Dock Store: focus" }).click();
  await expect(page.getByRole("dialog", { name: "Store" })).toBeVisible();
});

test("fills the screen when a window is maximized on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  await page.getByRole("button", { name: "Maximize Portfolio" }).click();

  await expect(page.getByRole("dialog", { name: "Portfolio" })).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Running applications" }),
  ).toBeHidden();
  await expect(
    page.getByRole("navigation", { name: "Mobile applications" }),
  ).toHaveCount(0);
  const box = await page.getByRole("dialog", { name: "Portfolio" }).boundingBox();

  expect(box).toMatchObject({
    x: 0,
    y: 0,
    width: 390,
    height: 844,
  });
});

test("scrolls mobile icons horizontally and exposes stacked windows", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  const icons = page.getByRole("region", { name: "Applications" });

  await expect(icons).toBeVisible();
  await expect
    .poll(async () =>
      icons.evaluate((node) => node.scrollWidth - node.clientWidth),
    )
    .toBeGreaterThan(0);

  await icons.evaluate((node) => {
    node.scrollLeft = node.scrollWidth;
  });

  await expect
    .poll(async () => icons.evaluate((node) => node.scrollLeft))
    .toBeGreaterThan(0);

  const singleWindowBox = await page
    .getByRole("dialog", { name: "Portfolio" })
    .boundingBox();

  await page.getByRole("button", { name: "Open Store" }).click();
  await expect(page.getByRole("dialog", { name: "Store" })).toBeVisible();

  const storeBox = await page.getByRole("dialog", { name: "Store" }).boundingBox();
  const portfolioBox = await page
    .getByRole("dialog", { name: "Portfolio" })
    .boundingBox();

  expect(singleWindowBox?.height).toBeGreaterThan(700);
  expect(storeBox?.height).toBeLessThan((singleWindowBox?.height ?? 0) - 80);
  expect(portfolioBox?.y).toBeLessThan((storeBox?.y ?? 0) + (storeBox?.height ?? 0));
});
