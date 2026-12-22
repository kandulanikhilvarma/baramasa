import { makerBySlug } from "@/content/makers";
import { bySlug } from "@/content/products";
import { tastingBySlug } from "@/content/tastings";
import { canBook, nextBatches } from "./batches";
import { itemKey } from "./cart-key";
import { daysBetween, weekday, weekIndex, type Day } from "./dates";
import { freshness, type Freshness } from "./freshness";
import { arrival, deliveryFee, validPin } from "./pincode";
import { planJars } from "./plan";
import type { Item } from "./order-schema";
import { priceOn } from "./price";

export type Problem = "unknown" | "closed" | "stale";
export type Line = { item: Item; key: string; title: string; lot: string | null; capacity: number; price: number; arrive: Day | null; fresh: Freshness | null; zone: string | null; problem?: Problem };

function price(item: Item, pin: string | undefined, today: Day): Line {
  const line: Line = { item, key: itemKey(item), title: "", lot: null, capacity: 0, price: 0, arrive: null, fresh: null, zone: null };
  if (item.kind === "plan") {
    const jars = planJars(item.mode, item.months, today);
    if (jars.length < item.months) return { ...line, problem: "unknown" };
    return { ...line, title: `${item.months}`, price: jars.reduce((sum, j) => sum + j.price, 0) };
  }
  if (item.kind === "seat") {
    const t = tastingBySlug.get(item.slug);
    if (!t) return { ...line, problem: "unknown" };
    const open = weekday(item.day) === t.weekday && weekIndex(item.day) % t.everyWeeks === 0 && daysBetween(today, item.day) >= 1 && daysBetween(today, item.day) <= 90;
    return { ...line, title: t.title, lot: `tasting-${t.slug}:${item.day}`, capacity: t.seats, price: t.price, problem: open ? undefined : "closed" };
  }
  const p = bySlug.get(item.slug), maker = p && makerBySlug.get(p.maker);
  if (!p || !maker) return { ...line, problem: "unknown" };
  const batch = nextBatches(p, today, 8).find((b) => b.cook === item.day);
  const arrive = pin && validPin(pin) ? arrival(item.day, maker.zone, pin) : null;
  const fresh = arrive ? freshness(item.day, arrive, p.shelfDays) : null;
  return {
    ...line, title: p.name.en, lot: `${p.slug}:${item.day}`, capacity: p.batch.jars, price: priceOn(p, today), arrive, fresh, zone: maker.zone,
    problem: !batch || !canBook(batch, today) ? "closed" : fresh && !fresh.ok ? "stale" : undefined,
  };
}

export type Quote = { parcels: { lines: Line[]; items: number; delivery: number }[]; items: number; delivery: number; total: number; ok: boolean };

/** The one place money is worked out. The cart uses it to show a price and the server uses it to charge one. */
export function quote(parcels: { pin?: string; items: Item[] }[], today: Day): Quote {
  const priced = parcels.map(({ pin, items }) => {
    const lines = items.map((i) => price(i, pin, today));
    const jars = lines.filter((l) => l.zone && !l.problem);
    const jarTotal = jars.reduce((s, l) => s + l.price * l.item.qty, 0);
    // One charge per address, however many kitchens cook for it.
    const delivery = pin && validPin(pin) ? Math.max(0, ...jars.map((l) => deliveryFee(l.zone!, pin, jarTotal))) : 0;
    return { lines, items: lines.reduce((s, l) => s + l.price * l.item.qty, 0), delivery };
  });
  const items = priced.reduce((s, p) => s + p.items, 0), delivery = priced.reduce((s, p) => s + p.delivery, 0);
  return { parcels: priced, items, delivery, total: items + delivery, ok: priced.every((p) => p.lines.every((l) => !l.problem)) };
}
