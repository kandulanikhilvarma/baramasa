import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const pages = ["/", "/te", "/hi", "/shop", "/shop?q=sattvic+sweets+under+500", "/p/gajar-halwa", "/p/avakaya", "/season", "/map", "/gifts", "/ask", "/cart", "/tastings", "/plans", "/shelves", "/makers", "/how", "/you", "/desk", "/privacy"];
for (const path of pages)
  test(`${path} fits, has no errors and passes axe`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    expect((await page.goto(path))?.status()).toBe(200);
    await page.waitForLoadState("networkidle");
    await expect(page.locator("h1")).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target).join(", ")}`)).toEqual([]);
    expect(errors).toEqual([]);
  });

test("unknown pages answer 404", async ({ page }) => {
  expect((await page.goto("/nothing-here"))?.status()).toBe(404);
  expect((await page.goto("/order/not-an-order/key"))?.status()).toBe(404);
  expect((await page.goto("/p/not-a-food"))?.status()).toBe(404);
});
test("/en moves to the root", async ({ page }) => {
  await page.goto("/en/shop");
  expect(new URL(page.url()).pathname).toBe("/shop");
});

test("the film waits for a press, has captions, and its files are there", async ({ page }) => {
  await page.goto("/");
  const film = page.locator("#film video");
  await expect(film).toHaveAttribute("controls", "");
  await expect(film).toHaveAttribute("preload", "none");
  await expect(film).not.toHaveAttribute("autoplay");
  const files = { poster: await film.getAttribute("poster"), film: await film.locator("source").getAttribute("src"), captions: await film.locator("track[kind=captions]").getAttribute("src") };
  for (const [what, path] of Object.entries(files)) expect((await page.request.head(path!)).status(), what).toBe(200);
  await page.locator("#film summary").click();
  await expect(page.locator("#film details")).toContainText("So it says no.");
});
