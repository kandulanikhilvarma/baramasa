import { cities } from "@/content/cities";
import { festivals } from "@/content/festivals";
import type { Kind, Mode, Product } from "@/content/types";
import { validPin } from "./pincode";

/** What a buyer asked for, read from one sentence in any mix of languages. */
export type Wish = {
  terms: string[];
  modes: Mode[];
  avoid: string[];
  kind?: Kind;
  max?: number;
  maxHeat?: number;
  minHeat?: number;
  month?: number;
  festival?: string;
  pin?: string;
  gift: boolean;
};

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

const MODES: [Mode, RegExp][] = [
  ["sattvic", /\b(sattvi[ck]|satvi[ck]|(no|without|bina)\s+(onions?|garlic|pya+[jz]|lahsun|ulli|vellulli)(\s*(,|or|and|nor|aur|\/|&)?\s*(no\s+)?(onions?|garlic|pya+[jz]|lahsun|vellulli))?|ulli\w*\s+(vellulli\s+)?lekunda)\b|సాత్విక|ఉల్లి\S*\s*(వెల్లుల్లి\s*)?లేకుండా|सात्विक|बिना\s+प्याज़?(\s*(और|या|,)?\s*लहसुन)?/i],
  ["jain", /\bjain\b|జైన|जैन/i],
  ["vrat", /\b(vrat|vratam|fast(?!\s+(delivery|shipping))|fasting|ekadas[hi]+|upva+s|upavasam|navratri|farali)\b|ఉపవాస\S*|ఏకాదశి|వ్రత\S*|व्रत|उपवास|एकादशी/i],
  ["vegan", /\b(vegan|dairy[- ]free|(no|without|bina)\s+(dairy|milk|ghee|doodh|dudh))\b|పాలు లేకుండా|बिना दूध/i],
];
const KINDS: [Kind, RegExp][] = [
  ["pickle", /\b(pickles?|acha+r|pachadi|uragaya|oorugai)\b|పచ్చడి|ఊరగాయ|अचार/i],
  ["sweet", /\b(sweets?|mithai|meetha|dessert|teepi)\b|తీపి|మిఠాయి|मिठाई|मीठा/i],
  ["snack", /\b(snacks?|namkeen|savou?ry|crunchy|chirutindi)\b|చిరుతిండి|नमकीन/i],
  ["drink", /\b(drinks?|tea|chai|beverages?|peene|peena)\b|టీ|चाय|पीने/i],
];
const ALLERGENS: [string, RegExp][] = [
  ["Peanut", /peanuts?|groundnuts?|moongphali|palli|వేరుశనగ|मूँ?ं?गफली/i],
  ["Milk", /milk|dairy|lactose|ghee|\bdoodh|\bdudh|పాలు|दूध/i],
  ["Sesame", /sesame|\btil\b|నువ్వు\S*|तिल/i],
  ["Mustard", /mustard|\brai\b|ఆవాలు|राई/i],
  ["Wheat", /wheat|gluten|గోధుమ|गेहूँ/i],
  ["Almond", /almonds?|badam/i],
  ["Cashew", /cashews?|kaju/i],
  ["Pistachio", /pistachios?|pista/i],
];
const NUTS = ["Peanut", "Almond", "Cashew", "Pistachio"];
const AVOID = /(?:allerg(?:y|ic)\s+to|\bno|\bwithout|\bbina|बिना|\bfree of|\bavoids?|\bhates?|\bdislikes?|\b(?:can(?:no|['’]?)t|can not|do(?:es)?(?:n['’]?t| not))\s+(?:have|eat|drink|take|like|want))\s+([\p{L}\p{M}\s,]+?)(?=$|[.!?;]|\bbut\b|\band\s+(?:wants?|needs?|loves?|likes?)\b|\bunder\b|\bto\b|\bfor\b|\bbelow\b|\d)/giu;
/** The same, said after the food: "sesame allergy", "doodh nahi", "నువ్వులు లేకుండా". */
const AVOID_AFTER = String.raw`[\s-]*(?:se\s+allerg\w*|allerg\w*|intoleran\w*|free\b(?!\s+(?:delivery|shipping))|nahin?\b|lekunda\b|vaddu\b|లేకుండా|వద్దు|नहीं|से\s+एलर्जी)`;
const LESS_HEAT = /\b((less|not|low|no)\s+(too\s+)?(spicy|spice|heat|hot|chilli)|mild|kam\s+(teekha|tikha|mirch)|karam\s+(thakkuva|takkuva|vaddu))\b|కారం\s*(తక్కువ|వద్దు)|कम\s*(तीखा|मिर्च)/i;
const MORE_HEAT = /\b(spicy|very hot|teekha|tikha|karam(ga)?)\b|కారం\S*|तीखा/i;
const GIFT = /\b(gifts?|gifting|send|bhej\w*|pampin\w*|pampu|for\s+(my\s+)?(mom|mum|mother|dad|father|parents|wife|husband|sister|brother|friend|boss|team|clients?|nani|dadi|amma|nanna)|(mummy|papa|maa|didi|bhai|nani|dadi)\s+ke\s+liye|(amma|nanna|akka)\s*(ki|kosam))\b|కోసం|పంపిం\S*|పంపాలి|के लिए|भेज\S*/i;
const NOW = /\b(in season|this month|right now|fresh now)\b|ఇప్పుడు|अभी|इस महीने/i;

const STOP = new Set(
  ("a an the i me my we us you of in on at to for from with and or is are was be it that this some any something anything want need like feel eating eat find get give show please can could would do have has made make home style good best nice real authentic traditional food foods item items box jar jars " +
    "ghar jaisa jaise wala wali ka ki ke ko kuch hai hain chahiye mujhe liye aur se par pe mein karna kosam kavali naaku konchem lanti laga intlo inti cheppandi undi " +
    "under below less than within upto up max maximum rs inr rupees only around about price budget spicy mild send gift gifts by before mummy papa mom mum mother dad father amma nanna deliver delivery order reach").split(" "),
);
const STOP_INDIC = new Set(["ఇంటి", "లాంటి", "కావాలి", "నాకు", "ఏదైనా", "లోపు", "తక్కువ", "కోసం", "घर", "जैसा", "जैसी", "का", "की", "के", "को", "कुछ", "चाहिए", "मुझे", "और", "से", "कम", "में", "लिए", "है"]);

export const fold = (w: string) =>
  /[a-z]/i.test(w)
    ? w.toLowerCase().normalize("NFKD").replace(/[^a-z]/g, "")
        .replace(/ee|ii/g, "i").replace(/oo|uu|ou/g, "u").replace(/aa+/g, "a")
        .replace(/([sctdkgpbj])h/g, "$1").replace(/w/g, "v").replace(/z/g, "j").replace(/q|ck/g, "k").replace(/y/g, "i").replace(/(.)\1+/g, "$1")
    : w.normalize("NFC");

export const words = (s: string) => s.split(/[^\p{L}\p{M}]+/u).filter(Boolean);

export function understand(input: string, today: string): Wish {
  let s = ` ${input.normalize("NFC").slice(0, 400)} `;
  const take = (re: RegExp) => {
    const hit = re.test(s);
    if (hit) s = s.replace(new RegExp(re.source, `g${re.flags}`), " ");
    return hit;
  };
  const wish: Wish = { terms: [], modes: [], avoid: [], gift: false };

  const pin = s.match(/(?<!\d)[1-8]\d{2}\s?\d{3}(?!\d)/)?.[0];
  if (pin && validPin(pin.replace(/\s/, ""))) {
    wish.pin = pin.replace(/\s/, "");
    s = s.replace(pin, " ");
  }
  const money = s.match(/(?:under|below|less than|within|up ?to|max(?:imum)?|₹|\brs\.?)\s*₹?\s*(?:rs\.?\s*)?(\d[\d,]*)/i) ?? s.match(/(\d[\d,]*)\s*(?:rs|rupees|rupaye|se kam|ke andar|tak|lopu|లోపు|से कम|तक|రూపాయ\S*|रुपये)/i);
  if (money) {
    const n = Number(money[1].replace(/,/g, ""));
    if (n >= 50 && n <= 50_000) wish.max = n;
    s = s.replace(money[0], " ");
  }

  for (const [mode, re] of MODES) if (take(re)) wish.modes.push(mode);
  s = s.replace(AVOID, (whole, list: string) => {
    const hits = ALLERGENS.filter(([, re]) => re.test(list)).map(([a]) => a);
    if (/\bnuts?\b/i.test(list)) hits.push(...NUTS);
    wish.avoid.push(...hits);
    return hits.length ? " " : whole;
  });
  for (const [name, re] of ALLERGENS) if (take(new RegExp(`(?:${re.source})${AVOID_AFTER}`, "i"))) wish.avoid.push(name);
  wish.avoid = [...new Set(wish.avoid)];

  if (take(LESS_HEAT)) wish.maxHeat = 2;
  else if (take(MORE_HEAT)) wish.minHeat = 3;
  wish.gift = take(GIFT);

  for (const f of festivals) if (f.match.test(s)) { wish.festival = f.key; s = s.replace(f.match, " "); break; }
  if (take(NOW)) wish.month = Number(today.slice(5, 7));
  const m = MONTHS.findIndex((x) => new RegExp(`\\b(in|for|by)\\s+(${x}|${x.slice(0, 3)})\\b`, "i").test(s));
  if (m >= 0) { wish.month = m + 1; s = s.replace(new RegExp(`\\b${MONTHS[m]}\\b|\\b${MONTHS[m].slice(0, 3)}\\b`, "i"), " "); }

  for (const [name, code] of Object.entries(cities)) {
    const re = new RegExp(`\\b(?:to|in|at)\\s+${name}\\b|\\b${name}\\s+(?:ko|ki|ku|me|mein|bhej\\w*)\\b`, "i");
    if (re.test(s)) { wish.pin ??= code; s = s.replace(re, " "); break; }
  }
  for (const [kind, re] of KINDS) if (re.test(s)) { wish.kind = kind; break; }
  wish.terms = words(s).filter((w) => w.length > 1 && !STOP.has(w.toLowerCase()) && !STOP_INDIC.has(w));
  return wish;
}

export const fits = (p: Product, w: Pick<Wish, "modes" | "avoid" | "max" | "maxHeat" | "minHeat" | "month">, price: number) =>
  w.modes.every((m) => p.modes.includes(m)) &&
  !w.avoid.some((a) => p.allergens.some((x) => x.startsWith(a))) &&
  (w.max === undefined || price <= w.max) &&
  (w.maxHeat === undefined || p.heat <= w.maxHeat) &&
  (w.minHeat === undefined || p.heat >= w.minHeat) &&
  (w.month === undefined || p.months.includes(w.month));
