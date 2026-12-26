import { expect, test, type Page } from "@playwright/test";

const fill = async (page: Page, name: string) => {
  await page.getByLabel("Full name").fill(name);
  await page.getByLabel("Mobile number").fill("98765 43210");
  await page.getByLabel("House, street, area").fill("12 Test Street, Sample Nagar");
};

test("find, book, pay, follow and review", async ({ page }) => {
  test.slow();
  await page.goto("/");
  await page.getByRole("searchbox").or(page.getByRole("textbox", { name: "Describe what you want to eat" })).first().fill("carrot halwa");
  await page.getByRole("button", { name: "Find it" }).click();
  await expect(page).toHaveURL(/\/shop\?q=/);
  await page.getByRole("link", { name: /Red carrot halwa/ }).first().click();
  await page.getByRole("main").getByLabel("Delivery pincode").fill("411001");
  await page.getByRole("main").getByRole("button", { name: "Save pincode" }).click();
  await expect(page.getByText(/of 12 days left/)).toBeVisible();
  await page.getByRole("button", { name: "Add to cart" }).click();
  await page.getByRole("link", { name: "Go to cart" }).click();

  await page.getByRole("button", { name: /Place order/ }).click();
  await expect(page.getByText("Write a name")).toBeVisible();
  await fill(page, "Test Buyer");
  await page.getByRole("button", { name: /Place order/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pay to book your jars", { timeout: 20_000 });
  await page.getByRole("button", { name: /Pay ₹/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Booked/, { timeout: 20_000 });
  for (const step of ["Cooked", "Packed", "On the way", "Delivered"]) {
    await page.getByRole("button", { name: "Move it one step" }).click();
    await expect(page.locator("[aria-current=step]")).toHaveText(step, { timeout: 15_000 });
  }
  await page.getByText("5★").click();
  await page.getByLabel("What would you tell a friend?").fill("Automatic test review, not for showing.");
  await page.getByLabel("Name to show").fill("Test");
  await page.getByRole("button", { name: "Send review" }).click();
  await expect(page.getByText(/Review sent|A person reads it/).first()).toBeVisible();
  // Placing an order expires every page that shows stock. They must be built again, not lost.
  for (const path of ["/", "/te", "/p/gajar-halwa"]) expect((await page.request.get(path)).status(), path).toBe(200);
});

test("a pincode saved before the page has loaded is kept", async ({ page }) => {
  let release = () => {};
  const slow = new Promise<void>((go) => { release = go; });
  await page.route("**/_next/static/**/*.js*", async (route) => { await slow; await route.continue(); });
  await page.goto("/p/gajar-halwa", { waitUntil: "commit" });
  const main = page.getByRole("main");
  await main.getByLabel("Delivery pincode").fill("411001");
  await main.getByRole("button", { name: "Save pincode" }).click();
  release();
  await expect(page.getByText(/of 12 days left/)).toBeVisible({ timeout: 15_000 });
  expect(new URL(page.url()).search).toBe("");
});
test("a wrong pincode stays in the box with the reason", async ({ page }) => {
  await page.goto("/p/gajar-halwa", { waitUntil: "networkidle" });
  const main = page.getByRole("main"), box = main.getByLabel("Delivery pincode");
  await box.fill("99");
  await main.getByRole("button", { name: "Save pincode" }).click();
  await expect(box).toHaveAttribute("aria-invalid", "true");
  await expect(box).toHaveValue("99");
});

test("food that would arrive too old cannot be added", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("baramasa.v1", JSON.stringify({ pin: "744101", people: [{ id: "me", name: "", pin: "744101", items: [] }] })));
  await page.goto("/p/gajar-halwa");
  await expect(page.getByText(/cannot go there/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Add to cart" })).toHaveCount(0);
});

test("two gifts become two parcels, and the card page hides the price", async ({ page }) => {
  await page.goto("/gifts");
  await page.getByText("Til ladoo").click();
  await page.getByLabel("Name on the parcel").fill("Amma");
  await page.getByLabel("Pincode").last().fill("520001");
  await page.getByLabel("Card language").selectOption("te");
  await page.getByRole("button", { name: "Add a person" }).click();
  await page.getByLabel("Name on the parcel").nth(1).fill("Ravi");
  await page.getByRole("main").getByLabel("Pincode").nth(1).fill("400001");
  await page.getByRole("button", { name: "Add gifts to cart" }).click();
  await page.getByRole("link", { name: "Go to cart" }).click();
  for (const [i, phone] of ["9876543210", "9876543211"].entries()) {
    await page.getByLabel("Mobile number").nth(i).fill(phone);
    await page.getByLabel("House, street, area").nth(i).fill(`${i + 1} Test Street, Sample Nagar`);
  }
  await page.getByRole("button", { name: /Place order/ }).click();
  await page.getByRole("button", { name: /Pay ₹/ }).click({ timeout: 20_000 });
  const card = page.getByRole("link", { name: /See the page Amma gets/ });
  await expect(card).toBeVisible({ timeout: 20_000 });
  await page.goto((await card.getAttribute("href"))!);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Amma");
  await expect(page.getByRole("main")).not.toContainText("₹");
});

test("the chat answers from the catalogue in the language asked", async ({ page }) => {
  await page.goto("/ask");
  await page.getByRole("button", { name: "Gajar halwa to 400001" }).click();
  await expect(page.getByRole("log")).toContainText("Red carrot halwa", { timeout: 15_000 });
  await expect(page.getByRole("log")).toContainText("₹520");
  await page.getByLabel("Write a message").fill("తీపి కావాలి");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByRole("log").locator("p[lang=te]")).toBeVisible({ timeout: 15_000 });
});

test("the desk stays shut without its code", async ({ page }) => {
  await page.goto("/desk");
  await expect(page.getByRole("heading", { name: "Parcels to move" })).toHaveCount(0);
  await page.getByLabel("Desk code").fill("wrong");
  await page.getByRole("button", { name: "Unlock" }).click();
  await expect(page.getByText("That code is wrong.")).toBeVisible();
});
