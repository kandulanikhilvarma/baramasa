"use client";

import { useSyncExternalStore } from "react";
import { itemKey } from "./cart-key";
import type { Gift, Item } from "./order-schema";

/** Kept on this phone only. Names and pincodes, never street addresses or phone numbers. */
export type Person = { id: string; name: string; pin?: string; gift?: Gift; items: Item[] };
export type Shop = { pin?: string; people: Person[] };

const KEY = "baramasa.v1";
const empty: Shop = { people: [{ id: "me", name: "", items: [] }] };
let state: Shop | undefined;
const listeners = new Set<() => void>();

function load(): Shop {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "") as Shop;
    if (Array.isArray(saved.people) && saved.people[0]?.id === "me" && saved.people.every((p) => Array.isArray(p.items))) return saved;
  } catch {
    // Nothing saved yet, or storage is blocked. Start empty.
  }
  return empty;
}
export const getShop = () => (state ??= load());

export function setShop(change: (s: Shop) => Shop) {
  state = change(getShop());
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Private mode: the cart still works until the page closes.
  }
  listeners.forEach((f) => f());
}
function subscribe(f: () => void) {
  const sync = (e: StorageEvent) => { if (e.key === KEY) { state = undefined; f(); } };
  listeners.add(f);
  addEventListener("storage", sync);
  return () => { listeners.delete(f); removeEventListener("storage", sync); };
}
export const useShop = () => useSyncExternalStore(subscribe, getShop, () => empty);
export const count = (s: Shop) => s.people.reduce((n, p) => n + p.items.reduce((m, i) => m + i.qty, 0), 0);

export function addItem(item: Item, personId = "me") {
  setShop((s) => ({
    ...s,
    people: s.people.map((p) => {
      if (p.id !== personId) return p;
      const same = p.items.find((i) => itemKey(i) === itemKey(item));
      if (!same) return { ...p, items: [...p.items, item] };
      if (same.kind === "plan") return p;
      return { ...p, items: p.items.map((i) => (i === same ? { ...same, qty: Math.min(20, same.qty + item.qty) } : i)) };
    }),
  }));
}
export const setQty = (personId: string, key: string, qty: number) =>
  setShop((s) => ({
    ...s,
    people: s.people
      .map((p) => (p.id === personId ? { ...p, items: p.items.flatMap((i) => (itemKey(i) !== key ? [i] : qty < 1 ? [] : i.kind === "plan" ? [i] : [{ ...i, qty: Math.min(20, qty) }])) } : p))
      .filter((p) => p.id === "me" || p.items.length),
  }));
export const setPin = (pin: string) => setShop((s) => ({ ...s, pin, people: s.people.map((p) => (p.id === "me" ? { ...p, pin } : p)) }));
export const emptyCart = () => setShop((s) => ({ pin: s.pin, people: [{ id: "me", name: "", pin: s.pin, items: [] }] }));
