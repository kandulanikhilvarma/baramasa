import type { Product } from "@/content/types";
import { addDays, daysBetween, monthOf, weekday, weekIndex, type Day } from "./dates";

export type Batch = { id: string; slug: string; cook: Day; jars: number };

/** Batches can be booked up to this many days ahead. Later ones take names for the queue. */
export const BOOK_AHEAD = 35;

/** Works out cooking days from the season and the kitchen's rhythm, so the shop can never show last season's food. */
export function nextBatches(p: Product, today: Day, count = 3): Batch[] {
  const out: Batch[] = [];
  for (let i = 1; i <= 400 && out.length < count; i++) {
    const cook = addDays(today, i);
    if (weekday(cook) !== p.batch.weekday || !p.months.includes(monthOf(cook))) continue;
    if (weekIndex(cook) % p.batch.everyWeeks !== 0) continue;
    out.push({ id: `${p.slug}:${cook}`, slug: p.slug, cook, jars: p.batch.jars });
  }
  return out;
}

export const canBook = (b: Batch, today: Day) => daysBetween(today, b.cook) >= 1 && daysBetween(today, b.cook) <= BOOK_AHEAD;
export const inSeason = (p: Product, month: number) => p.months.includes(month);
export const allYear = (p: Product) => p.months.length === 12;

/** Joins months into runs, wrapping December into January: [12, 1, 2] is one run. */
export function seasonRuns(months: number[]): [number, number][] {
  const has = new Set(months);
  if (has.size === 12) return [[1, 12]];
  const prev = (m: number) => ((m + 10) % 12) + 1, next = (m: number) => (m % 12) + 1;
  return [...has].filter((m) => !has.has(prev(m))).sort((a, b) => a - b).map((start) => {
    let end = start;
    while (has.has(next(end))) end = next(end);
    return [start, end];
  });
}

export type Stock = { left: number; closed: boolean };
export type Status = "open" | "few" | "full" | "waiting";

export function status(b: Batch, stock: Stock | undefined, today: Day): Status {
  if (!canBook(b, today)) return "waiting";
  const left = stock?.left ?? b.jars;
  if (stock?.closed || left <= 0) return "full";
  return left <= Math.ceil(b.jars * 0.2) ? "few" : "open";
}
