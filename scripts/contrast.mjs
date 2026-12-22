// Checks text colours against every background they sit on. Fails under the WCAG AA line.
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8"), months = readFileSync(new URL("../content/months.ts", import.meta.url), "utf8");
const c = Object.fromEntries([...css.matchAll(/--color-([a-z]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const pairs = [["ink", "page"], ["ink", "paper"], ["ink", "haldi"], ["ink", "mint"], ["ink", "ash"], ["soft", "page"], ["soft", "paper"], ["soft", "ash"], ["chilli", "page"], ["chilli", "paper"], ["leaf", "page"], ["cream", "glaze"], ["cream", "ink"], ["mint", "leaf"]].map(([a, b]) => [a, b, c[a], c[b]]);
for (const [, hex] of months.matchAll(/"(#[0-9a-f]{6})"/gi)) pairs.push(["ink", `month ${hex}`, c.ink, hex]);
let bad = 0;
for (const [a, b, x, y] of pairs) {
  if (!x || !y) throw new Error(`no colour for ${a} or ${b}`);
  const r = ratio(x, y);
  if (r < 4.5) { bad++; console.error(`${a} on ${b}: ${r.toFixed(2)}`); }
}
console.log(`${pairs.length} colour pairs, ${bad} under 4.5`);
process.exit(bad ? 1 : 0);
