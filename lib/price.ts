import type { Product } from "@/content/types";
import { addDays, type Day } from "./dates";

export function priceOn(p: Pick<Product, "prices">, day: Day): number {
  const past = p.prices.filter((x) => x.from <= day);
  return (past.at(-1) ?? p.prices[0]).inr;
}

/** Shown when a price has dropped: the lowest price in the 30 days before the drop. */
export function priceDrop(p: Pick<Product, "prices">, day: Day): { now: number; lowestBefore: number } | null {
  const i = p.prices.findLastIndex((x) => x.from <= day);
  if (i < 1) return null;
  const from = p.prices[i].from, windowStart = addDays(from, -30);
  if (day > addDays(from, 30)) return null;
  const before = p.prices.slice(0, i).filter((x, j) => (p.prices[j + 1]?.from ?? from) > windowStart);
  const lowestBefore = Math.min(...before.map((x) => x.inr));
  return p.prices[i].inr < lowestBefore ? { now: p.prices[i].inr, lowestBefore } : null;
}
