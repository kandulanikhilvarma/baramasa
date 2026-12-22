import "server-only";
import { orderSchema, type Gift, type OrderInput } from "../order-schema";
import { quote } from "../quote";
import { todayIST, type Day } from "../dates";
import { allow, sql, stockChanged } from "./db";
import { currentUser, hash, newKey, stamp, visitor } from "./session";

export type Placed = { ok: true; id: string; key: string } | { ok: false; why: "check" | "full" | "many" | "failed"; lot?: string };

/** Turns a cart into the JSON the database function takes. Prices are worked out again here, never read from the browser. */
export function toPayload(input: OrderInput, today: Day, extra: { keyHash: string; userId: string | null }) {
  const q = quote(input.parcels, today);
  if (!q.ok) return null;
  return {
    key_hash: extra.keyHash, user_id: extra.userId, lang: input.lang, items_total: q.items, delivery: q.delivery, test: true,
    parcels: input.parcels.map((p, i) => ({
      name: p.name, phone: p.phone, address: p.address, pincode: p.pin, gift: p.gift ?? null,
      items: q.parcels[i].lines.map((l) => ({
        lot: l.lot, kind: l.item.kind, product: l.item.kind === "plan" ? `plan-${l.item.mode}` : l.item.slug, day: l.item.kind === "plan" ? null : l.item.day,
        capacity: l.capacity, qty: l.item.qty, price: l.price, arrive: l.arrive, extra: l.item.kind === "plan" ? { mode: l.item.mode, months: l.item.months, from: today, skip: [] } : null,
      })),
    })),
  };
}

export async function placeOrder(raw: unknown): Promise<Placed> {
  const input = orderSchema.safeParse(raw);
  if (!input.success) return { ok: false, why: "check" };
  try {
    if (!(await allow(`order:${await visitor()}`, 10, 600))) return { ok: false, why: "many" };
    const key = newKey(), payload = toPayload(input.data, todayIST(), { keyHash: hash(key), userId: await currentUser() });
    if (!payload) return { ok: false, why: "check" };
    await sql()`select forget_preview()`;
    const [row] = await sql()`select hold_order(${JSON.stringify(payload)}::jsonb) as id`;
    stockChanged();
    return { ok: true, id: row.id, key };
  } catch (error) {
    const full = (error as Error).message?.match(/full:(\S+)/);
    if (full) return { ok: false, why: "full", lot: full[1] };
    console.error("order failed", error);
    return { ok: false, why: "failed" };
  }
}

export const stages = ["booked", "cooked", "packed", "on_the_way", "delivered"] as const;
export type Stage = (typeof stages)[number];
export type OrderItem = { id: string; lot: string | null; kind: "jar" | "seat" | "plan"; product: string; qty: number; price: number; arrive: Day | null; extra: { mode: string; months: number; from: Day; skip: number[] } | null };
export type Parcel = { id: string; name: string; address: string; pincode: string; gift: Gift | null; stage: Stage; tracking: string | null; items: OrderItem[] };
export type Order = { id: string; status: "held" | "paid" | "expired" | "cancelled" | "refund_due"; items: number; delivery: number; secondsLeft: number; parcels: Parcel[]; reviewed: string[] };

const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** An order opens with its private link, or for the person who placed it while signed in. */
export async function getOrder(id: string, key: string | null, userId: string | null = null): Promise<Order | null> {
  if (!uuid.test(id)) return null;
  const [o] = await sql()`
    select o.id, o.status, o.items_total as items, o.delivery, greatest(0, extract(epoch from o.hold_until - now()))::int as left,
      (select coalesce(json_agg(json_build_object('id', p.id::text, 'name', p.name, 'address', p.address, 'pincode', p.pincode, 'gift', p.gift, 'stage', p.stage, 'tracking', p.tracking,
        'items', (select json_agg(json_build_object('id', i.id::text, 'lot', i.lot_id, 'kind', i.kind, 'product', i.product, 'qty', i.qty, 'price', i.price, 'arrive', i.arrive, 'extra', i.extra) order by i.id) from items i where i.parcel_id = p.id)) order by p.id), '[]')
        from parcels p where p.order_id = o.id) as parcels,
      (select coalesce(json_agg(r.product), '[]') from reviews r where r.order_id = o.id) as reviewed
    from orders o where o.id = ${id} and (o.key_hash = ${key ? hash(key) : ""} or (o.user_id is not null and o.user_id = ${userId}::uuid))`;
  if (!o) return null;
  const late = o.status === "held" && o.left === 0;
  return { id: o.id, status: late ? "expired" : o.status, items: o.items, delivery: o.delivery, secondsLeft: o.left, parcels: o.parcels, reviewed: o.reviewed };
}

export async function markPaid(id: string, event: string, provider: string, rupees: number): Promise<string> {
  const [row] = await sql()`select pay_order(${id}::uuid, ${event}, ${provider}, ${rupees}) as outcome`;
  stockChanged();
  return row.outcome;
}

/** The link on a gift card opens what was sent and how to keep it, never the price or the address. */
export const giftToken = (parcelId: string) => `${parcelId}-${stamp("gift", parcelId).slice(0, 24)}`;
export async function openGift(token: string) {
  const id = token.match(/^(\d{1,18})-/)?.[1];
  if (!id || giftToken(id) !== token) return null;
  const [row] = await sql()`
    select p.name, p.gift, p.stage, (select json_agg(json_build_object('lot', i.lot_id, 'product', i.product, 'qty', i.qty) order by i.id) from items i where i.parcel_id = p.id and i.kind = 'jar') as items
    from parcels p join orders o on o.id = p.order_id where p.id = ${id} and o.status = 'paid'`;
  return (row ?? null) as { name: string; gift: Gift | null; stage: Stage; items: { lot: string; product: string; qty: number }[] | null } | null;
}
