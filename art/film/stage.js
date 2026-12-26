// Draws any moment of the film from the time alone, so frames can be made in any order and by several pages at once.
const W = 1920, H = 1080, VIEW = 880;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const part = (t, from, long) => clamp((t - from) / long);
const soft = (p) => p * p * (3 - 2 * p), out = (p) => 1 - (1 - p) ** 4, mix = (a, b, p) => a + (b - a) * p;
const land = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-6 * p) * Math.cos(9 * p));
const two = (n) => String(n).padStart(2, "0"), four = (n) => String(n).padStart(4, "0");
let FILM, waits = [];
const scenes = [];

function add(parent, tag, name = "", html = "", style = {}) {
  const e = document.createElement(tag);
  e.className = name;
  e.innerHTML = html;
  for (const [k, v] of Object.entries(style)) e.style[k] = typeof v === "number" && !["opacity", "zIndex", "fontWeight"].includes(k) ? `${v}px` : v;
  parent.append(e);
  return e;
}
function picture(parent, src, style = {}) {
  const e = add(parent, "img", !src.endsWith(".png") ? "" : src.endsWith("-open.png") ? "jar" : "shut", "", style);
  e.src = src;
  return e;
}
/** Hidden pictures cost nothing. A shown one is opened before the frame is taken. */
function show(e, on, opacity = 1) {
  e.style.visibility = on ? "inherit" : "hidden";
  e.style.opacity = opacity;
  if (on) waits.push(e.decode());
}

/** Words that arrive as they are spoken. Words between * are lit. */
function say(parent, text, style) {
  const box = add(parent, "p", "say", "", style);
  let lit = false, seen = 0;
  const words = text.split(" ").map((raw) => {
    if (raw.startsWith("*")) lit = true;
    const word = raw.replaceAll("*", ""), span = add(box, "span", "", lit ? `<em>${word}</em>` : word);
    box.append(" ");
    if (/\*[.,?]?$/.test(raw)) lit = false;
    seen += word.length + 1;
    return { span, from: seen - word.length - 1 };
  });
  return (t, from, long, until = Infinity) => {
    const gone = soft(part(t, until - 0.15, 0.15));
    box.style.visibility = t < from - 0.1 || gone === 1 ? "hidden" : "inherit";
    box.style.opacity = 1 - gone;
    for (const { span, from: f } of words) {
      const p = out(part(t, from + (f / seen) * long - 0.08, 0.3));
      span.style.opacity = p;
      span.style.transform = `translateY(${mix(0.34, 0, p)}em)`;
    }
  };
}

/** A rendered clip. Between two frames it shows a little of both. */
function clip(parent, name, frames, style) {
  const box = add(parent, "div", "abs", "", { width: 760, height: 950, transformOrigin: "50% 78%", ...style });
  const all = Array.from({ length: frames }, (_, i) => picture(box, `../out/${name}/${four(i)}.png`, { width: "100%", height: "100%" }));
  return {
    box,
    at(f) {
      const x = clamp(f, 0, frames - 1), n = Math.floor(x), rest = x - n;
      all.forEach((e, i) => show(e, i === n || (i === n + 1 && rest > 0.01), i === n + 1 ? rest : 1));
    },
  };
}

/** The site's own pages above, the spoken words below. The camera travels a path of [second, x, y, scale]. */
function product(s, names, lines) {
  const view = add(s, "div", "view"), cam = add(view, "div", "cam"), band = add(s, "div", "band");
  const list = FILM.screens[s.dataset.id];
  const shots = Object.fromEntries(names.map((n) => {
    const { file, clip: c } = list[n];
    return [n, picture(cam, `../out/film/screens/${file}`, c ? { left: c.x, top: c.y, width: c.width, height: c.height } : {})];
  }));
  const words = lines.map(([text, size = 76]) => say(band, text, { left: 96, top: 100 - size * 0.56, fontSize: size, whiteSpace: "nowrap" }));
  return {
    view, cam, band, words,
    spot: (shot, name) => { const [x, y, w, h] = list[shot].spots[name]; return [x + w / 2, y + h / 2]; },
    turn(shown) { for (const n of names) { const o = shown[n] ?? 0; show(shots[n], o > 0, o); } },
    fly(t, path) {
      const i = Math.max(0, path.findLastIndex(([at]) => at <= t)), a = path[i], b = path[Math.min(i + 1, path.length - 1)];
      const p = b[0] > a[0] ? soft(part(t, a[0], b[0] - a[0])) : 0;
      const z = mix(a[3], b[3], p), x = clamp(mix(a[1], b[1], p), W / 2 / z, 1280 - W / 2 / z), y = clamp(mix(a[2], b[2], p), VIEW / 2 / z, 860 - VIEW / 2 / z);
      cam.style.transform = `translate(${W / 2 - x * z}px, ${VIEW / 2 - y * z}px) scale(${z})`;
    },
  };
}

const MAKE = {
  jar(s, { lines: [line] }) {
    s.style.background = "#F2894B";
    const jar = clip(s, "lift", 45, { left: 960, top: 40, width: 880, height: 1100 });
    const words = say(s, "This shop *won’t* *sell* you this.", { left: 110, top: 250, width: 960, fontSize: 176 });
    s.style.setProperty("--lit", "#fbf3ea");
    return (t) => {
      jar.at(t * 15);
      jar.box.style.transform = `scale(${1.12 - 0.04 * out(part(t, 0, 1.2)) + 0.008 * t})`;
      words(t, line.at - 0.3, line.long * 0.8);
    };
  },

  refuse(s, { lines: [line] }) {
    const C = FILM.cues.refuse, p = product(s, ["0", "1", "2", "3", "4", "5", "6", "7"], [["Carrot halwa keeps *twelve* *days.*", 66], ["It would land with *three.*", 66]]);
    const [fx, fy] = p.spot("0", "field"), [nx, ny] = p.spot("7", "no");
    const pips = Array.from({ length: 12 }, (_, i) => add(p.band, "i", "pip", "", { left: 1090 + i * 62, top: 78 }));
    return (t) => {
      const typed = clamp(Math.floor((t - C.type) / C.step) + 1, 0, 6);
      p.turn({ [t >= C.save ? "7" : typed]: 1 });
      p.fly(t, [[0, 600, 380, 1.55], [0.7, fx + 120, fy - 40, 2.7], [C.save - 0.1, fx + 120, fy - 40, 2.8], [C.save + 0.65, nx, ny - 10, 2.95], [6, nx, ny - 10, 3.2]]);
      p.words[0](t, line.at, 2, C.drain);
      p.words[1](t, C.drain, 1.4);
      pips.forEach((e, i) => {
        const here = land(part(t, 0.9 + i * 0.05, 0.4)), gone = out(part(t, C.drain + (11 - i) * C.drop, 0.25)) * (i > 2 ? 1 : 0);
        e.style.transform = `scale(${here * mix(1, 0.42, gone)})`;
        e.style.background = gone > 0.5 ? "#7d4a42" : i < 3 && t > C.drain + 9 * C.drop ? "#F2894B" : "#8fbf9c";
      });
    };
  },

  no(s, { lines: [line] }) {
    s.style.background = "#F2894B";
    const jar = clip(s, "shut", 24, { left: 960, top: 40, width: 880, height: 1100 });
    const words = say(s, "So it says no.", { left: 110, top: 330, width: 900, fontSize: 210 });
    return (t) => {
      const C = FILM.cues.no, hit = t - C.land;
      jar.at((t - C.fall) * 30);
      const knock = hit < 0 ? 0 : Math.sin(hit * 65) * Math.exp(-hit * 11);
      jar.box.style.transform = `scale(${1.12 + 0.012 * t})`;
      s.style.transform = `translate(${knock * 5}px, ${knock * 13}px) scale(1.01)`;
      words(t, line.at - 0.05, line.long * 0.8);
    };
  },

  name(s, { lines: [line] }) {
    const sky = add(s, "div", "fill", "", { background: "var(--glaze)" });
    const wide = 262, at = (i) => 960 + (i - 5.5) * 151 - wide / 2;
    const jars = Array.from({ length: 12 }, (_, i) => picture(s, `../out/${two(i + 1)}-shut.png`, { left: at(i), bottom: i % 2 ? 44 : -4, width: wide, zIndex: i % 2 ? 0 : 1 }));
    const big = clip(s, "shut", 24, { left: 960, top: 40, width: 880, height: 1100, zIndex: 3 });
    const name = say(s, "Baramasa", { left: 0, right: 0, top: 150, textAlign: "center", fontSize: 330, color: "var(--cream)", zIndex: 4 });
    const what = say(s, "Food from small Indian kitchens, *in* *its* *month.*", { left: 0, right: 0, top: 552, textAlign: "center", fontSize: 70, color: "var(--cream)", zIndex: 4 });
    return (t) => {
      const C = FILM.cues.name, go = soft(part(t, 0.45, 0.6));
      sky.style.clipPath = `circle(${out(part(t, 0.35, 0.8)) * 130}% at 73% 60%)`;
      s.style.background = "#F2894B";
      big.at(23 - (t - C.open) * 40);
      big.box.style.visibility = go === 1 ? "hidden" : "inherit";
      big.box.style.transform = `translate(${mix(0, 380, go)}px, ${mix(0, 210, go)}px) scale(${mix(1.14, 0.3, go)})`;
      big.box.style.opacity = 1 - part(go, 0.75, 0.25);
      jars.forEach((e, i) => {
        const p = land(part(t, C.jars + i * C.each, 0.55));
        show(e, t > C.jars + i * C.each);
        e.style.transform = `translateY(${mix(420, 0, p)}px)`;
      });
      name(t, line.at + 0.35, 0.5);
      what(t, line.at + 1.35, line.long - 1.5);
    };
  },

  months(s) {
    const pages = FILM.months.map(([month, food, colour], i) => {
      const box = add(s, "div", "fill", "", { background: colour });
      const n = add(box, "p", "say", month, { left: 100, top: 300, fontSize: month.length > 7 ? 230 : 300 });
      const f = add(box, "p", "note", food, { left: 116, top: 660, fontSize: 84 });
      return { box, n, f, jar: picture(box, `../out/${two(i + 1)}-open.png`, { left: 930, top: 70, height: 960 }) };
    });
    const wall = add(s, "div", "fill"), tiles = FILM.months.map(([, , colour], i) => {
      const box = add(wall, "div", "abs", "", { left: (i % 6) * 320, top: i < 6 ? 0 : 390, width: 321, height: 391, background: colour, overflow: "hidden" });
      return { box, jar: picture(box, `../out/${two(i + 1)}-open.png`, { left: 22, top: 40, width: 276 }) };
    });
    const foot = add(wall, "div", "fill", "", { top: 780, background: "var(--glaze)", color: "var(--cream)" });
    const words = say(foot, "Twelve months. *Twelve* *reasons* *to* *wait.*", { left: 0, right: 0, top: 88, textAlign: "center", fontSize: 108 });
    return (t) => {
      const C = FILM.cues.months;
      pages.forEach(({ box, n, f, jar }, i) => {
        const from = i * C.each, on = t >= from && t < from + C.each + 0.26 && t < C.all + 0.4, p = out(part(t, from, 0.26));
        box.style.visibility = on ? "inherit" : "hidden";
        show(jar, on);
        box.style.clipPath = i ? `inset(${(1 - p) * 100}% 0 0 0)` : "none";
        jar.style.transform = `translateY(${mix(170, 0, p)}px) scale(${1 + 0.05 * (t - from)}) rotate(${mix(4, 0, p)}deg)`;
        n.style.transform = `translateY(${mix(90, 0, p)}px)`;
        f.style.transform = `translateY(${mix(150, 0, p)}px)`;
      });
      wall.style.visibility = t < C.all ? "hidden" : "inherit";
      tiles.forEach(({ box, jar }, i) => {
        const p = out(part(t, C.all + ((i % 6) + Math.floor(i / 6)) * 0.03, 0.3));
        box.style.transform = `scale(${p})`;
        show(jar, t >= C.all);
      });
      foot.style.transform = `translateY(${mix(300, 0, out(part(t, C.all, 0.35)))}px)`;
      words(t, C.all + 0.1, 0.5);
    };
  },

  ask(s, { lines: [one, two_] }) {
    const C = FILM.cues.ask, typed = Array.from({ length: 21 }, (_, i) => `t${i + 1}`);
    const p = product(s, ["0", ...typed, "shop", "chat0", "chat1"], [["Ask the way you’d ask *a* *cousin.*"], ["In English, *Telugu* or Hindi."]]);
    const [fx, fy] = p.spot("0", "form"), [rx, ry] = p.spot("chat1", "reply");
    return (t) => {
      const n = clamp(Math.floor((t - C.type) / C.step) + 1, 0, 21), late = t - C.send - 0.25;
      if (t < C.go) p.turn({ 0: 1, ...(n && { [`t${n}`]: 1 }) });
      else if (t < C.chat) p.turn({ shop: 1 });
      else p.turn({ chat0: late < 0 ? 1 : 0, chat1: late < 0 ? 0 : 1 });
      if (t < C.go) p.fly(t, [[0, 640, 400, 1.6], [0.6, fx + 20, fy - 10, 2.75], [C.go, fx + 20, fy - 10, 2.9]]);
      else if (t < C.chat) p.fly(t, [[C.go, 400, 250, 1.9], [C.go + 0.9, 640, 560, 1.52], [C.chat, 640, 600, 1.52]]);
      else p.fly(t, [[C.chat, 420, 500, 1.8], [C.send + 0.2, 420, 420, 1.85], [C.send + 0.9, rx + 20, ry + 90, 2.15], [7.5, rx + 20, ry + 110, 2.25]]);
      p.words[0](t, one.at, one.long, two_.at - 0.2);
      p.words[1](t, two_.at, two_.long);
    };
  },

  order(s, { lines: [one, two_] }) {
    const C = FILM.cues.order, p = product(s, ["0"], [["Order *before* the cooking day."], ["See when it’s cooked, when it lands, *and* *days* *left.*", 66]]);
    const [bx, by] = p.spot("0", "batch"), [fx, fy] = p.spot("0", "fresh"), [x, y, w, h] = FILM.screens.order[0].spots.bar;
    const ring = add(p.cam, "div", "abs", "", { left: bx - 285, top: by - 32, width: 570, height: 64, borderRadius: 18, boxShadow: "0 0 0 4px #f4b70a" });
    const bar = add(p.cam, "div", "abs", "", { left: x, top: y, width: w, height: h, borderRadius: 99, overflow: "hidden", background: "#e3e6df" });
    const fill = add(bar, "div", "", "", { height: "100%", borderRadius: 99, background: "#0f4d3a" });
    return (t) => {
      p.turn({ 0: 1 });
      p.fly(t, [[0, 640, 330, 1.5], [0.2, 640, 330, 1.5], [1, bx, by + 30, 2.9], [C.fresh + 0.2, bx, by + 30, 2.95], [C.fresh + 0.9, fx, fy + 10, 2.95], [5.6, fx, fy + 10, 3], [6.3, 640, 350, 1.5]]);
      ring.style.opacity = part(t, 1.2, 0.2) * (1 - part(t, C.fresh, 0.3));
      fill.style.width = `${(7 / 12) * 100 * out(part(t, C.fill, 0.9))}%`;
      p.words[0](t, one.at, one.long, two_.at);
      p.words[1](t, two_.at, two_.long);
    };
  },

  map(s, { lines: [line] }) {
    const C = FILM.cues.map, p = product(s, ["0", "1", "2", "3", "4", "5", "6", "7"], [["Pick a town. *See* *what* *it* *cooks.*"]]);
    p.view.style.background = "#0f4d3a";
    return (t) => {
      p.turn({ [Math.min(7, Math.floor(t / C.each))]: 1 });
      p.fly(t, [[0, 640, 300, 1.5], [C.stop, 640, 310, 1.56], [C.stop + 0.7, 548, 460, 1.74], [4.5, 548, 465, 1.76]]);
      p.words[0](t, line.at, line.long);
    };
  },

  gift(s, { lines: [line] }) {
    const C = FILM.cues.gift, p = product(s, ["0", "1"], [["To your mother, *in* *her* *language.*"], ["And *no* *price* in the box."]]);
    const [wx, wy] = p.spot("1", "words"), [hx, hy] = FILM.screens.gift[1].spots.hide;
    return (t) => {
      const turn = soft(part(t, C.flip, 0.25));
      p.turn({ 0: 1, 1: turn });
      p.fly(t, [[0, 640, 260, 1.5], [0.4, 640, 260, 1.5], [1.3, wx, wy - 40, 2.7], [C.price - 0.1, wx, wy - 40, 2.8], [C.price + 0.6, hx + 290, hy + 10, 2.9], [5.25, hx + 290, hy + 10, 3]]);
      p.words[0](t, line.at, 1.9, C.price);
      p.words[1](t, C.price, 0.9);
    };
  },

  proof(s, { lines: [line] }) {
    s.style.background = "var(--leaf)";
    const C = FILM.cues.proof;
    const jars = Array.from({ length: 5 }, (_, i) => picture(s, "../out/12-shut.png", { left: 850 + i * 196, top: 610, width: 250 }));
    const lamps = jars.map((_, i) => add(s, "div", "abs", "sold", { left: 910 + i * 196, top: 905, width: 130, textAlign: "center", fontSize: 40, fontWeight: 700, color: "var(--glaze)", background: "var(--haldi)", borderRadius: 99, padding: "8px 0 4px" }));
    // Which buyer gets which jar. The other seven are turned away.
    const wins = { 1: 0, 4: 1, 6: 2, 8: 3, 11: 4 };
    const dots = Array.from({ length: 12 }, (_, i) => ({ e: add(s, "i", "abs", "", { width: 60, height: 60, borderRadius: "50%", left: -30, top: -30 }), x: 890 + i * 82, y: 190, to: wins[i] ?? null, aim: [975 + (wins[i] ?? (i * 5) % 5) * 196, 650] }));
    const big = say(s, "Twelve buyers. Five jars. *Same* *second.*", { left: 100, top: 130, width: 660, fontSize: 116, color: "var(--cream)" });
    const sold = say(s, "Exactly *five* sold.", { left: 100, top: 130, width: 640, fontSize: 176, color: "var(--cream)" });
    const small = add(s, "p", "note", "Our own test: 12 orders placed at once for a batch of 5 jars. Five went through, seven were told it had sold out.", { left: 106, top: 850, width: 600, fontSize: 38, color: "#d5e6d6" });
    return (t) => {
      jars.forEach((e, i) => { const p = land(part(t, 0.1 + i * 0.05, 0.5)); show(e, true); e.style.transform = `translateY(${mix(300, 0, p)}px)`; });
      dots.forEach(({ e, x, y, to, aim }, i) => {
        const here = land(part(t, C.ask + i * 0.05, 0.35)), go = part(t, C.go, 0.6) ** 2, back = to === null ? out(part(t, C.go + 0.6, 0.7)) : 0;
        const px = mix(mix(x, aim[0], go), x, back), py = mix(mix(y, aim[1], go), y + 130, back);
        e.style.transform = `translate(${px}px, ${py}px) scale(${here * (to === null ? 1 : 1 - part(t, C.go + 0.58, 0.12))})`;
        e.style.background = back > 0.1 ? "#4f8069" : "var(--haldi)";
      });
      lamps.forEach((e, i) => (e.style.transform = `scale(${land(part(t, C.go + 0.6 + i * 0.11, 0.4))})`));
      big(t, line.at, 2.3, C.sold - 0.1);
      sold(t, C.sold, 1);
      small.style.opacity = part(t, C.sold + 0.6, 0.3);
    };
  },

  close(s, { lines: [line] }) {
    s.style.background = "#F2894B";
    const wide = 262, at = (i) => 960 + (i - 5.5) * 151 - wide / 2;
    const jars = Array.from({ length: 12 }, (_, i) => picture(s, `../out/${two(i + 1)}-shut.png`, { left: at(i), bottom: i % 2 ? 44 : -4, width: wide, zIndex: i % 2 ? 0 : 1 }));
    const words = say(s, "Food has a month.", { left: 0, right: 0, top: 110, textAlign: "center", fontSize: 226 });
    const go = add(s, "p", "try", FILM.address, { left: 960, top: 440, fontSize: 68, whiteSpace: "nowrap" });
    const small = add(s, "p", "note", "Working preview. Sample kitchens, test payments.", { left: 0, right: 0, top: 590, textAlign: "center", fontSize: 40 });
    return (t) => {
      // December last, because the film opened with its jar: it stands a little taller than the rest.
      jars.forEach((e, i) => { const p = land(part(t, i * 0.03, 0.5)); show(e, true); e.style.transform = `translateY(${mix(420, i === 11 ? -34 * soft(part(t, 2.2, 0.5)) : 0, p)}px)`; });
      words(t, line.at - 0.15, 0.9);
      const p = out(part(t, FILM.cues.close.address, 0.4));
      go.style.opacity = p;
      go.style.transform = `translate(-50%, ${mix(30, 0, p)}px)`;
      small.style.opacity = part(t, FILM.cues.close.address + 0.5, 0.3);
    };
  },
};

window.ready = async (film) => {
  FILM = film;
  await Promise.all([document.fonts.load("500 40px Playfair"), document.fonts.load("500 40px Anek"), document.fonts.load("700 40px Anek")]);
  for (const scene of film.scenes) {
    const box = add(document.getElementById("stage"), "div", "scene");
    box.dataset.id = scene.id;
    scenes.push({ scene, box, draw: MAKE[scene.id](box, scene) });
  }
};
window.draw = async (t) => {
  waits = [];
  for (const { scene, box, draw } of scenes) {
    const on = t >= scene.start - 1e-6 && t < scene.start + scene.seconds - 1e-6;
    box.style.visibility = on ? "visible" : "hidden";
    if (on) draw(t - scene.start);
  }
  await Promise.all(waits);
};
