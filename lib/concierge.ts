import { makerBySlug } from "@/content/makers";
import type { Lang, Product } from "@/content/types";
import { fill, words } from "@/content/words";
import { nextBatches, status, type Stock } from "./batches";
import { fmtDay, monthName, monthOf, type Day } from "./dates";
import { freshness } from "./freshness";
import { arrival, circle } from "./pincode";
import { priceOn } from "./price";
import { rank } from "./search";
import { understand, type Wish } from "./understand";

export type Reply = { lang: Lang; text: string; picks: string[]; wish: Wish; wantsPerson: boolean };

const TOPICS: [("store" | "inside" | "use" | "when"), RegExp][] = [
  ["store", /\b(stor(e|age|ing)|keep|fridge|expire|spoil|how long|kaise rakh\w*|ela (unch|dach)\w*)\b|ఎలా ఉంచ\S*|నిల్వ|कैसे रख\S*|कितने दिन/i],
  ["inside", /\b(ingredients?|what('s| is) in|contains?|allergens?|made (of|from|with))\b|పదార్థ\S*|ఏముంటుంది|सामग्री|किससे बन\S*/i],
  ["use", /\b(how (do|to|should|can)\s*(i|we)?\s*(eat|use|cook|serve)|recipes?|goes with)\b|ఎలా తిన\S*|कैसे खा\S*/i],
  ["when", /\b(when|next batch|reach|arrive)\b|ఎప్పుడు|कब/i],
];
const PERSON = /\b(human|insaan|manishi|call me|(talk|speak|chat)\s+(to|with)|(a\s+)?real person|(need|want|get|ask)\s+(me\s+)?(for\s+)?a\s+person)\b|^\W*person\W*$|మనిషి\S*|इंसान/i;
const HELLO = /^\s*(hi+|hello|hey|namaste|namaskaram|vanakkam|నమస్తే|నమస్కారం|नमस्ते)[\s!.]*$/i;
const THANKS = /^\s*(thanks?|thank you|dhanyavad\w*|shukriya|ok(ay)?|ధన్యవాదాలు|धन्यवाद|शुक्रिया)[\s!.]*$/i;

export const scriptOf = (s: string): Lang | null => (/[\u0C00-\u0C7F]/.test(s) ? "te" : /[\u0900-\u097F]/.test(s) ? "hi" : null);

/** When it is cooked and, with a pincode, when it lands. Says no when it would land too old. */
export function whenLine(p: Product, today: Day, lang: Lang, stock: Record<string, Stock> = {}, pin?: string): string {
  const t = words[lang], batches = nextBatches(p, today, 4);
  const b = batches.find((x) => ["open", "few"].includes(status(x, stock[x.id], today))) ?? batches[0];
  if (status(b, stock[b.id], today) === "waiting") return fill(t.card.opens, { month: monthName(monthOf(b.cook), lang) });
  if (!pin) return fill(t.card.cookedOnly, { cook: fmtDay(b.cook, lang) });
  const arrive = arrival(b.cook, makerBySlug.get(p.maker)!.zone, pin), f = freshness(b.cook, arrive, p.shelfDays);
  if (!f.ok) return fill(t.item.stale, { all: p.shelfDays, left: Math.max(0, f.daysLeft), place: circle(pin) ?? pin });
  return fill(t.card.cooked, { cook: fmtDay(b.cook, lang), arrive: fmtDay(arrive, lang) });
}

/** Every fact in a reply is read from the catalogue here. A language model may help read the question, never write the facts. */
export function answer(text: string, ctx: { today: Day; lang: Lang; stock?: Record<string, Stock>; pin?: string; wish?: Wish }): Reply {
  const lang = scriptOf(text) ?? ctx.lang, t = words[lang], wish = ctx.wish ?? understand(text, ctx.today);
  const pin = wish.pin ?? ctx.pin;
  const base = { lang, wish, wantsPerson: PERSON.test(text), picks: [] as string[] };
  if (base.wantsPerson) return { ...base, text: t.chat.personDone };
  if (HELLO.test(text)) return { ...base, text: t.say.hello };
  if (THANKS.test(text)) return { ...base, text: t.say.thanks };

  const { hits, loose } = rank(wish, ctx.today);
  const topic = TOPICS.find(([, re]) => re.test(text))?.[0];
  const p = hits[0];
  if (topic && p && !loose && wish.terms.length) {
    const name = p.name[lang];
    const line = {
      store: () => fill(t.say.store, { name, store: p.store }),
      inside: () => fill(t.say.inside, { name, inside: p.ingredients.join(", "), allergens: p.allergens.join(", ") || t.item.none }),
      use: () => fill(t.say.use, { name, use: p.uses.join(". ") }),
      when: () => `${fill(t.say.when, { name, when: whenLine(p, ctx.today, lang, ctx.stock, pin) })}${pin ? "" : ` ${t.say.pin}`}`,
    }[topic]();
    return { ...base, text: line, picks: [p.slug] };
  }
  if (!p) return { ...base, text: t.say.none };
  const top = hits.slice(0, 3);
  const lines = top.map((x) => fill(t.say.line, { name: x.name[lang], price: priceOn(x, ctx.today).toLocaleString("en-IN"), when: whenLine(x, ctx.today, lang, ctx.stock, pin) }));
  return { ...base, text: [loose ? t.say.loose : t.say.found, ...lines, ...(pin ? [] : [t.say.pin])].join("\n"), picks: top.map((x) => x.slug) };
}
