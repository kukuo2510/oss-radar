// 離線快取依路徑分開存：開過原型頁之後，離線開首頁仍然要是正式 App。
import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "allow" });

test("開過原型後離線開首頁，還是正式 App；原型離線也開得起來", async ({ context, page, baseURL }) => {
  const origin = new URL(baseURL).origin;
  // 對外連線一律擋掉。
  await context.route("**/*", (route) =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort()
  );

  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise((r) => navigator.serviceWorker.addEventListener("controllerchange", r, { once: true }));
    }
  });
  await page.goto("/prototype.html");
  await expect(page).toHaveTitle(/原型/);

  const cachedTitle = (path) =>
    page.evaluate(async (p) => {
      const hit = await caches.match(p);
      return hit ? (await hit.text()).match(/<title>(.*?)<\/title>/)[1] : null;
    }, path);
  await expect.poll(() => cachedTitle("/prototype.html")).toContain("原型");
  expect(await cachedTitle("/")).not.toContain("原型");

  await context.setOffline(true);
  await page.goto("/?text=");
  await expect(page).not.toHaveTitle(/原型/);
  await page.goto("/prototype.html");
  await expect(page).toHaveTitle(/原型/);
});
