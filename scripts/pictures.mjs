// Takes the README pictures from a running site: node scripts/pictures.mjs [url]
import { chromium } from "@playwright/test";
import sharp from "sharp";

const url = process.argv[2] ?? "http://localhost:3000", out = "docs/images";
const browser = await chromium.launch({ channel: "chrome" });
const open = async (path, width, height, run) => {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1.5, reducedMotion: "reduce" });
  await page.goto(url + path, { waitUntil: "networkidle" });
  if (run) await run(page);
  await page.evaluate(() => Promise.all([...document.images].map((i) => { i.loading = "eager"; return i.decode().catch(() => {}); })));
  await page.waitForTimeout(400);
  const shot = await page.screenshot();
  await page.close();
  return shot;
};
const save = (shot, name, width) => sharp(shot).resize({ width }).webp({ quality: 82 }).toFile(`${out}/${name}.webp`);
const row = async (shots, name) => {
  const h = 1100, parts = await Promise.all(shots.map((s) => sharp(s).resize({ height: h }).png().toBuffer({ resolveWithObject: true })));
  const gap = 28, width = parts.reduce((w, p) => w + p.info.width + gap, gap);
  let left = gap;
  const layers = parts.map((p) => { const l = { input: p.data, left, top: gap }; left += p.info.width + gap; return l; });
  await sharp({ create: { width, height: h + gap * 2, channels: 3, background: "#d5e6d6" } }).composite(layers).webp({ quality: 82 }).toFile(`${out}/${name}.webp`);
};

await save(await open("/", 1280, 800), "home", 1600);
await save(await open("/map", 1280, 1000), "map", 1400);
await save(await open("/p/gajar-halwa", 1280, 900, async (p) => {
  await p.getByRole("main").getByLabel("Delivery pincode").fill("411001");
  await p.getByRole("main").getByRole("button", { name: "Save pincode" }).click();
}), "batch", 1400);
await row([
  await open("/te", 390, 844),
  await open("/shop?q=sattvic+sweets+under+500", 390, 844),
  await open("/ask", 390, 844, async (p) => { await p.getByRole("button", { name: "Gajar halwa to 400001" }).click(); await p.getByRole("log").getByText("₹520").first().waitFor(); }),
  await open("/gifts", 390, 844, (p) => p.getByLabel("Card language").scrollIntoViewIfNeeded()),
], "phone");
await browser.close();
