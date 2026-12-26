// Makes the film: node art/film/make.mjs
//   --at 1,4.5     pictures at these seconds only, laid out in art/out/film/stills.jpg
//   --stills 2     one picture every 2 seconds
//   --only a,b     draw only these scenes again and keep the rest from last time
//   --sound        only the sound
//   --pack         only the files for the site, from the film already drawn
// Before it: art/jars.py (--clip lift, --clip shut), voice.mjs, screens.mjs
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { CUES, MONTHS, PLACED, RATE, SECONDS, SIZE } from "./script.mjs";
import { makeSound } from "./sound.mjs";

const HOLD = "art/out/film", OUT = "public/film", [W, H] = SIZE, args = process.argv.slice(2);
const after = (flag) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined);
const ffmpeg = (...a) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...a], { stdio: "inherit" });
const lines = JSON.parse(readFileSync(`${HOLD}/lines.json`, "utf8"));
const every = Number(after("--stills") ?? 0), only = after("--only")?.split(",");
const stills = after("--at")?.split(",").map(Number) ?? (every ? Array.from({ length: Math.floor(SECONDS / every) }, (_, i) => (i + 0.5) * every) : []);

const film = {
  cues: CUES, months: MONTHS, address: "baramasa-food.vercel.app",
  screens: JSON.parse(readFileSync(`${HOLD}/screens.json`, "utf8")),
  scenes: PLACED.map((s) => ({ ...s, lines: s.lines.map((l) => ({ ...l, long: lines[l.text].long })) })),
};
let browser;
async function open() {
  browser ??= await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist", "--allow-file-access-from-files"] });
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on("pageerror", (e) => console.log("PAGE", e.message));
  page.on("requestfailed", (r) => console.log("MISSING", r.url()));
  await page.goto(pathToFileURL("art/film/stage.html").href);
  await page.evaluate((f) => window.ready(f), film);
  return async (t) => {
    await page.evaluate((at) => window.draw(at), t);
    return page.screenshot({ type: "jpeg", quality: 96 });
  };
}

if (stills.length) {
  const picture = await open(), wide = Math.min(4, stills.length), [w, h] = stills.length > 6 ? [480, 270] : [760, 428], cells = [];
  for (const t of stills) cells.push({ input: await sharp(await picture(t)).resize(w, h).toBuffer(), left: (cells.length % wide) * (w + 6), top: Math.floor(cells.length / wide) * (h + 6) });
  await sharp({ create: { width: wide * (w + 6), height: Math.ceil(cells.length / wide) * (h + 6), channels: 3, background: "#888" } }).composite(cells).jpeg({ quality: 88 }).toFile(`${HOLD}/stills.jpg`);
  await browser.close();
  process.exit();
}

if (!args.includes("--pack")) {
  const heard = makeSound(lines, -16, `${HOLD}/film.wav`);
  console.log(`sound: ${heard.loud} LUFS, peak ${heard.peak} dB`);
  if (args.includes("--sound")) process.exit();

  // One file per scene, two drawn at a time, so a change to one scene doesn't cost the whole film.
  const queue = PLACED.filter((s) => !only || only.includes(s.id)), began = Date.now();
  await Promise.all([0, 1].map(async () => {
    const picture = queue.length ? await open() : null;
    for (let s; (s = queue.shift()); ) {
      const from = Math.round(s.start * RATE), to = Math.round((s.start + s.seconds) * RATE);
      const enc = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-r", `${RATE}`, "-i", "-", "-vf", "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p",
        "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-c:v", "libx264", "-preset", "veryfast", "-crf", "12", "-threads", "2", `${HOLD}/${s.id}.mkv`], { stdio: ["pipe", "inherit", "inherit"] });
      const closed = once(enc, "close");
      for (let f = from; f < to; f++) if (!enc.stdin.write(await picture(f / RATE))) await once(enc.stdin, "drain");
      enc.stdin.end();
      if ((await closed)[0]) throw new Error(`${s.id} did not encode`);
      console.log(`${s.id}: ${to - from} frames, ${Math.round((Date.now() - began) / 1000)} s so far`);
    }
  }));
  await browser?.close();
}
const undone = PLACED.filter((s) => !existsSync(`${HOLD}/${s.id}.mkv`)).map((s) => s.id);
if (undone.length) throw new Error(`Still to draw: ${undone.join(", ")}`);

// What the site and the README get: the film, the picture before it plays, and the captions.
mkdirSync(OUT, { recursive: true });
writeFileSync(`${HOLD}/parts.txt`, PLACED.map((s) => `file '${s.id}.mkv'`).join("\n"));
ffmpeg("-f", "concat", "-safe", "0", "-i", `${HOLD}/parts.txt`, "-i", `${HOLD}/film.wav`, "-c:v", "libx264", "-preset", "slow", "-crf", "21", "-maxrate", "2200k", "-bufsize", "4400k", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", "-t", `${SECONDS}`, `${OUT}/baramasa.mp4`);
ffmpeg("-ss", "1.9", "-i", `${HOLD}/jar.mkv`, "-frames:v", "1", `${HOLD}/poster.png`);
await sharp(`${HOLD}/poster.png`).resize(1280).webp({ quality: 82 }).toFile(`${OUT}/poster.webp`);
const clock = (t) => new Date(Math.round(t * 1000)).toISOString().slice(11, 23);
writeFileSync(`${OUT}/baramasa.vtt`, `WEBVTT\n\n${PLACED.flatMap((s) => s.lines.map((l) => `${clock(s.start + l.at)} --> ${clock(s.start + l.at + lines[l.text].long + 0.2)}\n${l.text}\n`)).join("\n")}`);
console.log(`${OUT}/baramasa.mp4: ${(statSync(`${OUT}/baramasa.mp4`).size / 1e6).toFixed(1)} MB, ${SECONDS} s`);
