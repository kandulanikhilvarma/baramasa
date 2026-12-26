// The film's sound: the voice, the jar, the taps and the music. All of it is worked out here from numbers, so nothing needs a licence.
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { BEAT, CUES, PLACED, SECONDS } from "./script.mjs";

const SR = 48000, TAU = 2 * Math.PI, hz = (note) => 440 * 2 ** ((note - 69) / 12);

export function readVoice(path) {
  const b = readFileSync(path);
  let at = 12, rate = 24000;
  while (at < b.length) {
    const id = b.toString("ascii", at, at + 4), size = b.readUInt32LE(at + 4);
    if (id === "fmt ") rate = b.readUInt32LE(at + 12);
    if (id === "data") {
      const body = b.subarray(at + 8, Math.min(b.length, at + 8 + size));
      return { rate, data: Float32Array.from({ length: body.length >> 1 }, (_, i) => body.readInt16LE(i * 2) / 32768) };
    }
    at += 8 + size + (size % 2);
  }
  throw new Error(`No sound in ${path}`);
}

/** Seconds of real speech: the file without the quiet at its end. */
export function spokenFor(path) {
  const { rate, data } = readVoice(path);
  let last = data.length - 1;
  while (last > 0 && Math.abs(data[last]) < 0.012) last--;
  return last / rate;
}

// D is home. The tune keeps to the five notes D E F# A B, so any two of them sit together.
const SCALE = [50, 52, 54, 57, 59], note = (n) => SCALE[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5);
const D = [38, 57, 62, 66], Bm = [35, 54, 59, 66], G = [31, 55, 59, 62], A = [33, 57, 61, 64];
const TUNE = [5, 7, 9, 7, 8, 7, 5, 4, 5, 7, 10, 9, 8, 7, 8, 5];
/** Who plays in each scene, and how loudly. `busy` fills in the quarter beats. */
const MOODS = {
  jar: { chords: [D], pad: 1.5, pluck: 1.4, bass: 0.8 },
  refuse: { chords: [D, Bm], pad: 0.7, pluck: 0.65, bass: 0.7, tabla: 0.45 },
  no: { chords: [] },
  name: { chords: [G, D], pad: 1, pluck: 0.8, bass: 0.9 },
  months: { chords: [D, G, Bm, A], pad: 0.6, pluck: 1, bass: 1, tabla: 1, busy: true },
  ask: { chords: [Bm, G, D], pad: 0.6, pluck: 0.7, bass: 0.9, tabla: 0.75 },
  order: { chords: [G, D, A], pad: 0.7, pluck: 0.7, bass: 0.9, tabla: 0.75 },
  map: { chords: [Bm, G], pad: 0.7, pluck: 0.9, bass: 0.9, tabla: 0.9, busy: true },
  gift: { chords: [G, D], pad: 1, pluck: 0.65, bass: 0.6 },
  proof: { chords: [Bm, A], pad: 0.6, pluck: 0.8, bass: 1, tabla: 1, busy: true },
  close: { chords: [G, D], pad: 1.6, pluck: 1.2, bass: 1, tabla: 0.4 },
};

export function makeSound(lines, loud, to) {
  const length = Math.ceil(SECONDS * SR), bus = () => [new Float32Array(length), new Float32Array(length)];
  const music = bus(), things = bus(), voices = bus(), air = bus();
  let seed = 7;
  const noise = () => (seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1;
  const put = (where, at, secs, pan, echo, wave) => {
    const from = Math.round(at * SR), l = Math.cos(((pan + 1) * Math.PI) / 4), r = Math.sin(((pan + 1) * Math.PI) / 4);
    for (let i = Math.max(0, -from); i < secs * SR && from + i < length; i++) {
      const v = wave(i / SR);
      where[0][from + i] += v * l; where[1][from + i] += v * r;
      air[0][from + i] += v * l * echo; air[1][from + i] += v * r * echo;
    }
  };
  const fade = (t, secs, a, b) => Math.min(1, t / a, Math.max(0, (secs - t) / b));
  const thud = (pitch, dies) => (t) => Math.sin(TAU * (pitch * t + (pitch * 0.9 * (1 - Math.exp(-t * 32))) / 32)) * Math.exp(-t * dies);
  const hiss = (dies, bright) => { let last = 0; return (t) => (last += bright * (noise() - last)) * Math.exp(-t * dies); };
  /** A plucked string: many partials, the high ones gone first. Each note is worked out once and kept. */
  const notes = {}, string = (n, dies = 3) => {
    const wave = (notes[`${n}/${dies}`] ??= Float32Array.from({ length: 1.4 * SR }, (_, i) => {
      const t = i / SR;
      let v = 0;
      for (let k = 1; k < 8; k++) v += (Math.sin(TAU * hz(n) * k * (1 + 0.0004 * k * k) * t) * Math.exp(-t * dies * (0.6 + 0.4 * k))) / k ** 1.15;
      return v * Math.min(1, t / 0.002);
    }));
    return (t) => wave[Math.round(t * SR)] ?? 0;
  };
  /** Fired clay struck by fired clay: short, and its partials don't line up. */
  const clay = (pitch, dies) => (t) => [1, 1.83, 2.71, 4.1].reduce((s, ratio, i) => s + (Math.sin(TAU * pitch * ratio * t) * Math.exp(-t * dies * (1 + i * 0.6))) / (i + 1), 0);
  const tick = (at, amp, pitch = 1900) => put(things, at, 0.05, 0.1, 0.12, (t) => amp * Math.sin(TAU * pitch * t) * Math.exp(-t * 120));
  const key = (at) => { const h = hiss(150, 0.7); put(things, at, 0.06, 0.15, 0.08, (t) => 0.2 * h(t) + 0.05 * thud(210, 70)(t)); };
  const tap = (at) => { const h = hiss(90, 0.5); put(things, at, 0.12, 0.1, 0.15, (t) => 0.24 * h(t) + 0.2 * thud(150, 40)(t)); };
  const rise = (at, secs, amp) => { let last = 0; put(things, at, secs, 0, 0.4, (t) => (last += (0.03 + 0.35 * (t / secs)) * (noise() - last)) * amp * (t / secs) ** 2); };

  for (const scene of PLACED) {
    const mood = MOODS[scene.id], beats = Math.round(scene.seconds / BEAT), first = Math.round(scene.start / BEAT);
    for (let b = 0; b < beats && mood.chords.length; b++) {
      const at = scene.start + b * BEAT, chord = mood.chords[Math.floor(b / 4) % mood.chords.length], last = scene.id === "refuse" && b === beats - 1;
      if (last) break; // One beat of quiet before the lid falls.
      if (mood.pad && b % 4 === 0) {
        const long = Math.min(4, beats - b - (scene.id === "refuse" ? 1 : 0)) * BEAT + (scene.id === "refuse" ? 0 : 0.5);
        for (const [i, n] of chord.slice(1).entries()) for (const off of [-0.06, 0.07]) put(music, at, long, i % 2 ? 0.55 : -0.55, 0.5, (t) => {
          const p = TAU * hz(n + off) * t;
          return mood.pad * 0.024 * (Math.sin(p) + 0.45 * Math.sin(2 * p) + 0.22 * Math.sin(3 * p) + 0.1 * Math.sin(5 * p)) * fade(t, long, 0.2, 0.4);
        });
      }
      if (mood.bass && b % 2 === 0) put(music, at, 1.4, 0, 0, (t) => mood.bass * 0.19 * (Math.sin(TAU * hz(chord[0]) * t) + 0.5 * Math.sin(TAU * 2 * hz(chord[0]) * t)) * Math.exp(-t * 2) * Math.min(1, t / 0.008));
      if (mood.pluck) for (const half of mood.busy ? [0, 0.25, 0.5, 0.75] : [0, 0.5]) {
        const soft = half % 0.5 ? 0.5 : 1, n = note(TUNE[((first + b) * 2 + half * 2 + (half % 0.5 ? 3 : 0)) % 16 | 0] + (half % 0.5 ? 5 : 0));
        const s = string(n, 3.4);
        put(music, at + half * BEAT, 1.3, half ? 0.35 : -0.3, 0.45, (t) => mood.pluck * soft * 0.07 * s(t));
      }
      if (mood.tabla) {
        // Low hand on the first and third quarter, high hand between.
        for (const [q, low, amp] of [[0, b % 2 === 0, 1], [0.5, false, 0.7], [0.75, b % 2 === 1, 0.6], ...(mood.busy ? [[0.25, false, 0.4]] : [])]) {
          if (low) put(music, at + q * BEAT, 0.5, -0.1, 0.12, (t) => mood.tabla * amp * 0.34 * Math.sin(TAU * (78 * t + 9 * t * t)) * Math.exp(-t * 9));
          else { const h = hiss(60, 0.6); put(music, at + q * BEAT, 0.25, 0.25, 0.2, (t) => mood.tabla * amp * (0.09 * clay(392, 20)(t) + 0.06 * h(t))); }
        }
      }
    }
  }

  const start = Object.fromEntries(PLACED.map((s) => [s.id, s.start])), C = CUES, on = (id, at) => start[id] + at;
  for (const s of PLACED) if (!["jar", "no", "name"].includes(s.id)) rise(s.start - 0.3, 0.3, 0.26);
  put(things, 0, 1.8, 0.2, 0.7, (t) => 0.1 * clay(620, 4)(t));
  for (let i = 0; i < 6; i++) key(on("refuse", C.refuse.type + i * C.refuse.step));
  tap(on("refuse", C.refuse.save));
  put(things, on("refuse", C.refuse.save + 0.1), 0.6, 0, 0.3, (t) => 0.3 * thud(98, 9)(t));
  for (let i = 0; i < 9; i++) tick(on("refuse", C.refuse.drain + i * C.refuse.drop), 0.13, 1500 - i * 70);
  // The lid: clay on clay, two smaller bounces, and the weight of it.
  for (const [after, amp] of [[0, 1], [0.19, 0.4], [0.31, 0.16]]) {
    const h = hiss(70, 0.5), at = on("no", C.no.land + after);
    put(things, at, 1.2, 0.05, 0.8, (t) => amp * (0.42 * clay(540, 13)(t) + 0.8 * thud(62, 8)(t) + 0.3 * h(t)));
  }
  put(things, on("name", C.name.open), 0.5, 0.05, 0.6, (t) => 0.2 * clay(700, 16)(t));
  rise(on("name", C.name.open), 0.6, 0.2);
  for (let i = 0; i < 12; i++) put(things, on("name", C.name.jars + i * C.name.each), 0.4, -0.7 + i * 0.13, 0.4, ((c) => (t) => 0.09 * c(t))(clay(hz(note(5 + i)), 18)));
  for (let i = 0; i < 12; i++) put(things, on("months", i * C.months.each), 1, -0.6 + i * 0.11, 0.45, ((s) => (t) => 0.15 * s(t))(string(note(5 + i), 4)));
  put(things, on("months", C.months.all), 1.4, 0, 0.6, (t) => 0.4 * thud(58, 5)(t));
  for (let i = 0; i < 21; i++) key(on("ask", C.ask.type + i * C.ask.step));
  tap(on("ask", C.ask.go)); tap(on("ask", C.ask.send));
  for (const [k, n] of [78, 81].entries()) put(things, on("ask", C.ask.send + 0.3 + k * 0.09), 0.9, 0.2, 0.5, ((s) => (t) => 0.12 * s(t))(string(n, 6)));
  for (let i = 0; i < 9; i++) tick(on("order", C.order.fill + i * 0.07), 0.08, 1100 + i * 90);
  for (let i = 0; i < 8; i++) put(things, on("map", i * C.map.each), 0.8, -0.4 + (i % 3) * 0.4, 0.5, ((s) => (t) => 0.16 * s(t))(string(note(8 + ((i * 3) % 7)), 5)));
  { const h = hiss(14, 0.35); put(things, on("gift", C.gift.flip), 0.4, 0.2, 0.3, (t) => 0.4 * h(t) * Math.min(1, t / 0.05)); }
  tap(on("gift", C.gift.price));
  for (let i = 0; i < 12; i++) tick(on("proof", C.proof.ask + i * 0.05), 0.09, 900 + i * 40);
  rise(on("proof", C.proof.go), 0.6, 0.3);
  for (let i = 0; i < 5; i++) put(things, on("proof", C.proof.go + 0.6 + i * 0.11), 0.9, -0.5 + i * 0.25, 0.5, ((c) => (t) => 0.2 * c(t))(clay(hz(note(10 + i)), 11)));
  put(things, on("close", C.close.address), 2.4, 0.1, 0.8, (t) => 0.09 * clay(880, 3)(t));

  for (const s of PLACED) for (const line of s.lines) {
    const { rate, data } = readVoice(lines[line.text].file);
    put(voices, s.start + line.at, data.length / rate, 0, 0.05, (t) => {
      const x = t * rate, n = Math.floor(x);
      return 0.95 * ((data[n] ?? 0) + ((data[n + 1] ?? 0) - (data[n] ?? 0)) * (x - n));
    });
  }

  // A small room: four delays that feed themselves, then two that spread.
  const wet = air.map((input, ear) => {
    let sum = new Float32Array(length);
    for (const ms of [29.7, 37.1, 41.1, 43.7]) {
      const d = Math.round(((ms + ear * 0.7) / 1000) * SR), line = new Float32Array(length);
      let dull = 0;
      for (let i = 0; i < length; i++) { dull += 0.42 * ((i >= d ? line[i - d] : 0) - dull); line[i] = input[i] + dull * 0.82; sum[i] += line[i] * 0.25; }
    }
    for (const ms of [5, 1.7]) {
      const d = Math.round((ms / 1000) * SR), spread = new Float32Array(length);
      for (let i = 0; i < length; i++) spread[i] = -0.7 * sum[i] + (i >= d ? sum[i - d] + 0.7 * spread[i - d] : 0);
      sum = spread;
    }
    return sum;
  });

  // The music steps back while the voice speaks.
  const mixed = new Float32Array(length * 2);
  let duck = 0;
  for (let i = 0; i < length; i++) {
    const talk = Math.min(1, Math.abs(voices[0][i]) * 12);
    duck += (talk - duck) * (talk > duck ? 0.0009 : 0.00006);
    const end = Math.min(1, (length - i) / (1.2 * SR));
    for (const ear of [0, 1]) mixed[i * 2 + ear] = (music[ear][i] * (1 - 0.55 * duck) + things[ear][i] * (1 - 0.35 * duck) + voices[ear][i] * 1.2 + wet[ear][i] * 0.42 * (1 - 0.3 * duck)) * end;
  }
  const raw = `${to}.raw.wav`;
  writeFileSync(raw, wav(mixed));
  const made = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", raw, "-af", `volume=${(loud - measure(raw).loud).toFixed(2)}dB,aresample=192000,alimiter=limit=0.8:level=false:attack=3:release=60,aresample=${SR}`, "-c:a", "pcm_s16le", to]);
  if (made.status !== 0) throw new Error(String(made.stderr));
  return measure(to);
}

function wav(sound) {
  const head = Buffer.alloc(44), size = sound.length * 4;
  head.write("RIFF", 0); head.writeUInt32LE(36 + size, 4); head.write("WAVEfmt ", 8); head.writeUInt32LE(16, 16);
  head.writeUInt16LE(3, 20); head.writeUInt16LE(2, 22); head.writeUInt32LE(SR, 24); head.writeUInt32LE(SR * 8, 28); head.writeUInt16LE(8, 32); head.writeUInt16LE(32, 34);
  head.write("data", 36); head.writeUInt32LE(size, 40);
  return Buffer.concat([head, Buffer.from(sound.buffer)]);
}

/** Loudness over the whole file, and its highest true peak. */
export function measure(path) {
  const text = String(spawnSync("ffmpeg", ["-hide_banner", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr).split("Summary:").at(-1);
  return { loud: Number(/I:\s+(-?[\d.]+) LUFS/.exec(text)[1]), peak: Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(text)[1]) };
}
