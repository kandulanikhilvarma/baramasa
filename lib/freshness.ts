import { addDays, daysBetween, type Day } from "./dates";

export const MIN_SHARE = 0.3;

export type Freshness = { bestBefore: Day; daysLeft: number; share: number; ok: boolean };

/** Food must reach the buyer with at least 30% of its life left. */
export function freshness(cook: Day, arrive: Day, shelfDays: number): Freshness {
  const daysLeft = shelfDays - daysBetween(cook, arrive);
  const share = Math.max(0, daysLeft / shelfDays);
  return { bestBefore: addDays(cook, shelfDays), daysLeft, share, ok: share >= MIN_SHARE };
}
