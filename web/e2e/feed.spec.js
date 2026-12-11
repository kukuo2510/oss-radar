import { expect, test } from "./support/test";

test("讚與略過會送 interactions", async ({ page, api }) => {
  await page.goto("/");
  const one = page.getByRole("article").filter({ hasText: "fake/repo-one" });
  const two = page.getByRole("article").filter({ hasText: "fake/repo-two" });
  const like = one.getByRole("button", { name: "讚" });

  await like.click();
  await expect(like).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => api.count("POST", "/interactions")).toBe(1);
  // 取消讚只改畫面，不送請求。
  await like.click();
  await expect(like).toHaveAttribute("aria-pressed", "false");

  await two.getByRole("button", { name: "略過" }).click();
  await expect(two).toHaveCount(0);
  await expect.poll(() => api.count("POST", "/interactions")).toBe(2);
  expect(api.find("POST", "/interactions").map((c) => c.body)).toEqual([
    { source: "github", source_id: "fake/repo-one", action: "like" },
    { source: "github", source_id: "fake/repo-two", action: "skip" },
  ]);
});
