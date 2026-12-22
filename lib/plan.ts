import { products } from "@/content/products";
import type { Mode, Product } from "@/content/types";
import { nextBatches, type Batch } from "./batches";
import { addDays, monthOf, type Day } from "./dates";
import { priceOn } from "./price";

export const planLengths = [3, 6, 12] as const;
/** Added to each monthly jar so the price shown is the price paid. */
export const PLAN_DELIVERY = 60;

export type PlanJar = { product: Product; batch: Batch; price: number };

/** One jar a month, always something cooked that month, never the same food twice until the list runs out. */
export function planJars(mode: Mode | "any", months: number, today: Day): PlanJar[] {
  const fits = products.filter((p) => mode === "any" || p.modes.includes(mode));
  const used = new Set<string>();
  const out: PlanJar[] = [];
  let from = `${today.slice(0, 7)}-01`;
  while (out.length < months) {
    from = `${addDays(from, 32).slice(0, 7)}-01`;
    const month = monthOf(from);
    const ready = fits
      .map((product) => ({ product, batch: nextBatches(product, addDays(from, -1), 1)[0] }))
      .filter((x) => x.batch && monthOf(x.batch.cook) === month && x.product.shelfDays >= 20);
    if (!ready.length) break;
    const fresh = ready.filter((x) => !used.has(x.product.slug));
    const pick = (fresh.length ? fresh : ready).sort((a, b) => a.product.months.length - b.product.months.length || a.batch.cook.localeCompare(b.batch.cook))[0];
    used.add(pick.product.slug);
    out.push({ ...pick, price: priceOn(pick.product, today) + PLAN_DELIVERY });
  }
  return out;
}
