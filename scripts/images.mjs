// Turns the Blender renders into the small WebP files the site serves.
import { mkdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const slugs = ["ariselu", "nolen-gur", "byadagi-chilli", "kokum", "avakaya", "alphonso-pulp", "gongura-pickle", "makhana", "banana-chips", "thekua", "til-ladoo", "gajar-halwa", "pootharekulu", "palkova", "lakadong-turmeric", "mysore-pak", "kahwa", "filter-coffee", "bhujia", "mathura-peda"];
const only = process.argv.includes("--jars-only");
const src = path.join(import.meta.dirname, "../art/out"), out = path.join(import.meta.dirname, "../public/jars");
mkdirSync(out, { recursive: true });
const two = (n) => String(n).padStart(2, "0");

/** The render's floor shadow never quite reaches zero, which shows as a box. Pull the faint end down to nothing. */
async function clean(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250) data[i] = Math.max(0, Math.round(((data[i] - 70) / 180) * 250 * 0.85));
  return sharp(data, { raw: info });
}

for (const [i, slug] of slugs.entries()) {
  const file = path.join(src, `${two(i + 1)}-open.png`);
  for (const size of [320, 640]) await (await clean(file)).resize(size, size).webp({ quality: 74, alphaQuality: 92, effort: 6 }).toFile(path.join(out, `${slug}-${size}.webp`));
}
if (only) process.exit(0);
const cell = 96;
await sharp({ create: { width: cell * 12, height: cell, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite(await Promise.all(slugs.slice(0, 12).map(async (_, i) => ({ input: await (await clean(path.join(src, `${two(i + 1)}-shut.png`))).extract({ left: 40, top: 20, width: 480, height: 560 }).resize({ height: cell, fit: "contain", width: cell, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer(), left: i * cell, top: 0 }))))
  .webp({ quality: 72, alphaQuality: 85 }).toFile(path.join(out, "shut.webp"));

const shelf = path.join(src, "shelf.png");
await (await clean(shelf)).resize(1600).webp({ quality: 72, alphaQuality: 90 }).toFile(path.join(out, "shelf.webp"));
const title = Buffer.from(`<svg width="1200" height="630"><text x="600" y="190" text-anchor="middle" font-family="Georgia, serif" font-size="120" fill="#26120F" letter-spacing="-4">Baramasa</text><text x="600" y="262" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="34" fill="#26120F">Food from small Indian kitchens, in its month</text></svg>`);
await sharp({ create: { width: 1200, height: 630, channels: 3, background: "#F4B70A" } })
  .composite([{ input: title }, { input: await (await clean(shelf)).resize(1320).extract({ left: 60, top: 0, width: 1200, height: 231 }).png().toBuffer(), left: 0, top: 350 }])
  .jpeg({ quality: 84 }).toFile(path.join(import.meta.dirname, "../app/opengraph-image.jpg"));

const icon = (await clean(path.join(src, "05-shut.png"))).extract({ left: 40, top: 20, width: 480, height: 540 });
const jar = await icon.resize({ width: 420, height: 420, fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
for (const [file, size] of [["../app/icon.png", 96], ["../app/apple-icon.png", 180], ["../public/icon-512.png", 512]])
  await sharp({ create: { width: 512, height: 512, channels: 4, background: "#F4B70A" } }).composite([{ input: jar, left: 46, top: 46 }]).png().toBuffer().then((b) => sharp(b).resize(size).png({ palette: true }).toFile(path.join(import.meta.dirname, file)));
