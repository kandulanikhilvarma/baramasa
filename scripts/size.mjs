// Adds up the JavaScript a page asks for, gzipped. Needs a finished build.
import { existsSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const LIMIT = 160;
let bad = 0;
for (const page of ["en", "en/p/gajar-halwa", "en/cart"]) {
  const file = `.next/server/app/${page}.html`;
  if (!existsSync(file)) throw new Error(`${file} is missing. Run the build first`);
  const scripts = new Set([...readFileSync(file, "utf8").matchAll(/<script[^>]+src="\/_next\/([^"?]+\.js)[^"]*"([^>]*)>/g)].filter((m) => !/nomodule/i.test(m[0])).map((m) => m[1]));
  const kb = [...scripts].reduce((s, f) => s + gzipSync(readFileSync(`.next/${decodeURIComponent(f)}`)).length, 0) / 1024;
  if (kb > LIMIT) bad++;
  console.log(`${page}: ${kb.toFixed(0)} KB of JavaScript in ${scripts.size} files (limit ${LIMIT})`);
}
process.exit(bad ? 1 : 0);
