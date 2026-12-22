import type { Product } from "@/content/types";
import { products } from "@/content/products";
import { priceOn } from "./price";
import { fits, fold, understand, words, type Wish } from "./understand";
import { monthOf, type Day } from "./dates";

function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + Number(a[i - 1] !== b[j - 1]));
    row = next;
  }
  return row[b.length];
}

const index = products.map((p) => {
  const bag = new Map<string, number>();
  const add = (text: string, weight: number) => words(text).forEach((w) => { const f = fold(w); if (f.length > 1 && (bag.get(f) ?? 0) < weight) bag.set(f, weight); });
  Object.values(p.name).forEach((n) => add(n, 10));
  p.aka.forEach((n) => add(n, 8));
  add(p.place, 6); add(p.kind, 4);
  p.ingredients.forEach((n) => add(n, 3));
  Object.values(p.line).forEach((n) => add(n, 2));
  return { p, bag };
});

function match(term: string, token: string): number {
  if (term === token) return 1;
  if (term.length >= 3 && token.startsWith(term)) return 0.8;
  if (token.length >= 4 && term.startsWith(token)) return 0.6;
  const slack = term.length >= 8 ? 2 : term.length >= 5 ? 1 : 0;
  return slack && distance(term, token, slack) <= slack ? 0.55 : 0;
}

export type Found = { wish: Wish; hits: Product[]; /** True when nothing matched the words and we fell back to the filters. */ loose: boolean };

export function rank(wish: Wish, today: Day): Found {
  const month = monthOf(today);
  const allowed = index.filter(({ p }) => fits(p, wish, priceOn(p, today)));
  const terms = wish.terms.map(fold).filter((t) => t.length > 1);
  const season = (p: Product) => (p.months.length < 12 && p.months.includes(month) ? 2 : p.months.includes(month) ? 1 : 0);

  /** "Beverage" and "peene" mean a drink too, so the kind counts even when its own word was not used. */
  const unsaid = wish.kind && !terms.some((t) => match(t, fold(wish.kind!))) ? wish.kind : undefined;

  if (terms.length) {
    const scored = allowed.map(({ p, bag }) => {
      let score = p.kind === unsaid ? 4 : 0;
      for (const t of terms) {
        let best = 0;
        for (const [token, weight] of bag) best = Math.max(best, match(t, token) * weight);
        score += best;
      }
      return { p, score };
    }).filter((x) => x.score > 0);
    const top = Math.max(0, ...scored.map((x) => x.score));
    if (top >= 1.5) {
      const hits = scored.filter((x) => x.score >= top * 0.45).sort((a, b) => b.score - a.score || season(b.p) - season(a.p)).map((x) => x.p);
      return { wish, hits, loose: false };
    }
  }
  const pool = allowed.map((x) => x.p).filter((p) => !wish.kind || p.kind === wish.kind);
  return { wish, hits: pool.sort((a, b) => season(b) - season(a)), loose: terms.length > 0 };
}

export const find = (q: string, today: Day) => rank(understand(q, today), today);
