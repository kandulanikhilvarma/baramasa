import type { Item } from "./order-schema";

/** On its own so the header can count jars without loading the catalogue. */
export const itemKey = (i: Item) => (i.kind === "plan" ? `plan:${i.mode}:${i.months}` : `${i.kind}:${i.slug}:${i.day}`);
