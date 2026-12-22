"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { bySlug } from "@/content/products";
import { allow, sql } from "@/lib/server/db";
import { getOrder, markPaid, placeOrder, stages, type Order, type Placed } from "@/lib/server/orders";
import { createCharge, razorpayReady } from "@/lib/server/razorpay";
import { currentUser, visitor } from "@/lib/server/session";
import type { FormState } from "./actions";

export const place = async (input: unknown): Promise<Placed> => placeOrder(input);

const ref = z.object({ id: z.string().max(40), key: z.string().max(60) });
async function mine(raw: unknown): Promise<Order | null> {
  const r = ref.safeParse(raw);
  return r.success ? getOrder(r.data.id, r.data.key, await currentUser()) : null;
}
const again = () => revalidatePath("/[lang]/order/[id]/[key]", "page");

/** Stands in for a bank while there are no Razorpay test keys. No money exists here. */
export async function payTest(raw: unknown): Promise<string> {
  const o = await mine(raw);
  if (!o || razorpayReady()) return "missing";
  const outcome = await markPaid(o.id, `test:${o.id}`, "simulated", o.items + o.delivery);
  again();
  return outcome;
}
export async function startRazorpay(raw: unknown) {
  const o = await mine(raw);
  if (!o || o.status !== "held" || !razorpayReady()) return null;
  return { ...(await createCharge(o.id, o.items + o.delivery)), amount: (o.items + o.delivery) * 100 };
}

/** Preview only: moves a paid order one step so a visitor can see the whole journey. */
export async function nextStage(raw: unknown) {
  const o = await mine(raw);
  if (o?.status !== "paid") return;
  const at = Math.min(...o.parcels.map((p) => stages.indexOf(p.stage)));
  await sql()`update parcels p set stage = ${stages[Math.min(at + 1, stages.length - 1)]} from orders o where p.order_id = o.id and o.id = ${o.id} and o.test`;
  again();
}

export async function skipMonth(raw: unknown, itemId: string, month: number) {
  const o = await mine(raw), item = o?.parcels.flatMap((p) => p.items).find((i) => i.id === itemId && i.kind === "plan");
  if (!o || !item?.extra || !Number.isInteger(month) || month < 0 || month >= item.extra.months) return;
  const skip = item.extra.skip.includes(month) ? item.extra.skip.filter((m) => m !== month) : [...item.extra.skip, month];
  await sql()`update items set extra = ${JSON.stringify({ ...item.extra, skip })}::jsonb where id = ${itemId}`;
  again();
}

const review = ref.extend({ product: z.string(), name: z.string().trim().min(1).max(40), stars: z.coerce.number().int().min(1).max(5), body: z.string().trim().min(10).max(600) });
export async function writeReview(_: FormState, data: FormData): Promise<FormState> {
  const r = review.safeParse(Object.fromEntries(data));
  if (!r.success) return { error: "Choose the stars and write at least ten letters." };
  const o = await mine(r.data);
  const got = o?.status === "paid" && o.parcels.some((p) => p.stage === "delivered" && p.items.some((i) => i.kind === "jar" && i.product === r.data.product));
  if (!o || !got || !bySlug.has(r.data.product)) return { error: "Only a delivered order can be reviewed." };
  if (!(await allow(`review:${await visitor()}`, 10, 3600))) return { error: "Too many tries. Wait an hour." };
  await sql()`insert into reviews (order_id, product, name, stars, body) values (${o.id}, ${r.data.product}, ${r.data.name}, ${r.data.stars}, ${r.data.body}) on conflict (order_id, product) do nothing`;
  again();
  return { ok: true };
}
