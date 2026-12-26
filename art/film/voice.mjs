// Records the film's voice with Kokoro-82M, an open speech model (Apache 2.0): node art/film/voice.mjs <node_modules with kokoro-js in it> [voice]
// Nothing is downloaded: the model has to be there already. Lines on disk are kept, so changing one sentence records one sentence.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { SCENES } from "./script.mjs";
import { spokenFor } from "./sound.mjs";

const [modules, voice = "af_heart"] = process.argv.slice(2), HOLD = "art/out/film";
if (!modules) throw new Error("Say where kokoro-js is installed");
mkdirSync(HOLD, { recursive: true });
const jobs = SCENES.flatMap((s) => s.lines).map(({ text, say = text }) => ({ text, say, file: `${HOLD}/${createHash("sha1").update(`${voice}|${say}`).digest("hex").slice(0, 10)}.wav` }));
const missing = jobs.filter((j) => !existsSync(j.file));

if (missing.length) {
  const load = (path) => import(pathToFileURL(join(modules, path)).href);
  const { env } = await load("kokoro-js/node_modules/@huggingface/transformers/dist/transformers.node.mjs");
  env.allowRemoteModels = false;
  const { KokoroTTS } = await load("kokoro-js/dist/kokoro.js");
  const tts = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "q8", device: "cpu" });
  for (const { say, file } of missing) {
    const sound = await tts.generate(say, { voice, speed: 1 });
    const tidy = "silenceremove=start_periods=1:start_threshold=-50dB,loudnorm=I=-18:TP=-2,apad=pad_dur=0.25";
    const made = spawnSync("ffmpeg", ["-y", "-i", "pipe:0", "-af", tidy, "-ar", "24000", "-ac", "1", file], { input: Buffer.from(sound.toWav()) });
    if (made.status !== 0) throw new Error(String(made.stderr));
  }
}

const lines = Object.fromEntries(jobs.map(({ text, file }) => [text, { file, long: spokenFor(file) }]));
writeFileSync(`${HOLD}/lines.json`, JSON.stringify(lines, null, 2));
let late = 0;
for (const s of SCENES)
  for (const [i, { at, text }] of s.lines.entries()) {
    const end = at + lines[text].long, next = s.lines[i + 1]?.at ?? s.seconds;
    if (end > next - 0.15) late++;
    console.log(`${end > next - 0.15 ? "LATE" : "ok  "} ${s.id.padEnd(7)} ${at.toFixed(2)} to ${end.toFixed(2)}, next at ${next}  ${text}`);
  }
process.exit(late ? 1 : 0);
