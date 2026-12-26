// Takes every screen the film shows from the running site: node art/film/screens.mjs [scene,scene]
// Each step is one picture, with the places on it the camera visits. Stops if a page no longer says what the voice says.
// Needs `npm start`; SITE changes the address. Places no order.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const SITE = process.env.SITE ?? "http://localhost:3000", OUT = "art/out/film/screens", LIST = "art/out/film/screens.json";
const VIEW = { width: 1280, height: 860 }, DPR = 2.5;
mkdirSync(OUT, { recursive: true });
const only = process.argv[2]?.split(","), list = existsSync(LIST) ? JSON.parse(readFileSync(LIST, "utf8")) : {};
const browser = await chromium.launch({ channel: "chrome" });
const must = (ok, what) => { if (!ok) throw new Error(`The page and the script no longer agree: ${what}`); };

async function open(path, pin) {
  const context = await browser.newContext({ viewport: VIEW, deviceScaleFactor: DPR, reducedMotion: "reduce", colorScheme: "light" });
  if (pin) await context.addInitScript((p) => localStorage.setItem("baramasa.v1", JSON.stringify({ pin: p, people: [{ id: "me", name: "", pin: p, items: [] }] })), pin);
  const page = await context.newPage();
  await page.goto(SITE + path, { waitUntil: "networkidle" });
  await page.addStyleTag({ content: "*{caret-color:transparent!important}html{scroll-behavior:auto!important}::-webkit-scrollbar{display:none}" });
  await page.evaluate(() => Promise.all([...document.images].map((i) => { i.loading = "eager"; return i.decode().catch(() => {}); })));
  return page;
}
const box = async (where) => { const b = await where.boundingBox(); return [b.x, b.y, b.width, b.height].map(Math.round); };
const top = (where, y) => where.evaluate((e, gap) => scrollTo(0, e.getBoundingClientRect().top + scrollY - gap), y);

const TAKE = {
  async refuse(shot) {
    const page = await open("/p/gajar-halwa"), main = page.getByRole("main"), field = main.getByLabel("Delivery pincode");
    await top(main.locator("fieldset"), 250);
    await shot(page, "0", { field: await box(field) });
    for (let i = 1; i <= 6; i++) {
      await field.fill("744101".slice(0, i));
      await shot(page, `${i}`, { field: await box(field) });
    }
    await main.getByRole("button", { name: "Save pincode" }).click();
    const no = main.getByText(/cannot go there/);
    await no.waitFor();
    const said = await no.innerText();
    must(/keeps 12 days and would reach .+ with 3 left/.test(said), said);
    console.log(said);
    await shot(page, "7", { no: await box(no) });
  },
  async order(shot) {
    const page = await open("/p/gajar-halwa", "411001"), main = page.getByRole("main"), fresh = main.locator("[role=status]", { hasText: "Reaches you with" });
    await top(main.locator("fieldset"), 250);
    const said = await fresh.innerText();
    must(/Reaches you with \d+ of 12 days left/.test(said), said);
    console.log(said, "|", await main.locator("fieldset label").first().innerText());
    await shot(page, "0", { batch: await box(main.locator("fieldset label").first()), fresh: await box(fresh), bar: await box(fresh.locator("div").first()), add: await box(main.getByRole("button", { name: "Add to cart" })) });
  },
  async ask(shot) {
    const words = "Something sattvic for Sankranti under ₹500";
    let page = await open("/");
    const field = page.locator("input[name=q]").first(), form = field.locator("xpath=ancestor::form");
    await shot(page, "0", { form: await box(form) });
    for (let i = 2; i <= words.length + 1; i += 2) {
      await field.fill(words.slice(0, i));
      const [x, y, width, height] = await box(form);
      await shot(page, `t${i / 2}`, {}, { x: x - 8, y: y - 8, width: width + 16, height: height + 16 });
    }
    await page.context().close();
    page = await open(`/shop?q=${encodeURIComponent(words)}`);
    const read = page.getByText("We read that as").first();
    await read.waitFor();
    await top(page.getByRole("main").locator("h1"), 40);
    console.log((await page.getByRole("main").innerText()).slice(0, 700).replaceAll("\n", " / "));
    await shot(page, "shop", { read: await box(read) });
    await page.context().close();
    page = await open("/ask");
    await page.getByLabel("Write a message").fill("తీపి కావాలి");
    await shot(page, "chat0");
    await page.getByRole("button", { name: "Send" }).click();
    const reply = page.getByRole("log").locator("p[lang=te]").first();
    await reply.waitFor({ timeout: 20_000 });
    await page.waitForTimeout(600);
    await top(page.getByRole("log"), 60);
    console.log(await page.getByRole("log").innerText());
    await shot(page, "chat1", { log: await box(page.getByRole("log")), reply: await box(reply) });
  },
  async map(shot) {
    const page = await open("/map"), pick = page.getByRole("main").locator("select").first(), map = page.getByRole("main").locator("svg[role=img]");
    await top(map, 40);
    for (const [i, town] of ["Srinagar", "Jaipur", "Lucknow", "Kolkata", "Guwahati", "Hyderabad", "Kozhikode", "Guntur"].entries()) {
      await pick.selectOption(town);
      await shot(page, `${i}`, { map: await box(map), town: await box(page.getByRole("main").locator("[aria-live=polite] p").first()) });
    }
  },
  async gift(shot) {
    const page = await open("/gifts"), main = page.getByRole("main");
    await main.getByText("Til ladoo").click();
    await main.getByLabel("Name on the parcel").fill("Amma");
    await main.getByLabel("Pincode").last().fill("520001");
    await page.evaluate(() => document.activeElement.blur());
    const row = main.locator("li", { has: page.getByLabel("Card language") });
    await top(row, 90);
    await main.getByLabel("Card language").selectOption("en");
    await shot(page, "0", { row: await box(row), words: await box(row.locator("textarea")) });
    await main.getByLabel("Card language").selectOption("te");
    const hide = main.locator("label", { hasText: "Leave the price out of the box" });
    must(await hide.locator("input").isChecked(), "the price is left out unless you ask for it");
    await shot(page, "1", { row: await box(row), words: await box(row.locator("textarea")), hide: await box(hide) });
  },
};

for (const [scene, take] of Object.entries(TAKE)) {
  if (only && !only.includes(scene)) continue;
  list[scene] = {};
  await take(async (page, name, spots = {}, clip) => {
    if (scene === "gift") await page.evaluate(() => document.activeElement.blur());
    const file = `${scene}-${name}.jpg`;
    await page.screenshot({ path: `${OUT}/${file}`, type: "jpeg", quality: 93, clip });
    list[scene][name] = { file, spots, ...(clip && { clip }) };
  });
  writeFileSync(LIST, JSON.stringify(list, null, 1));
  console.log(`${scene}: ${Object.keys(list[scene]).length} pictures`);
}
await browser.close();
