"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { bySlug } from "@/content/products";
import { nextBatches } from "@/lib/batches";
import { todayIST } from "@/lib/dates";
import { allow, sql, stockChanged } from "@/lib/server/db";
import { stages } from "@/lib/server/orders";
import { clearCookie, isDesk, same, setCookie, visitor } from "@/lib/server/session";
import { sendText, whatsappReady } from "@/lib/server/whatsapp";
import type { FormState } from "./actions";

const rowId = z.string().regex(/^\d{1,18}$/);
const desk = () => revalidatePath("/[lang]/desk", "page");
const must = async () => {
  if (!(await isDesk())) throw new Error("desk is locked");
};

export async function openDesk(_: FormState, data: FormData): Promise<FormState> {
  if (!(await allow(`desk:${await visitor()}`, 6, 900))) return { error: "Too many tries. Wait fifteen minutes." };
  const code = process.env.DESK_CODE;
  if (!code || !same(String(data.get("code") ?? ""), code)) return { error: "That code is wrong." };
  await setCookie("desk", "yes", 8 * 3600);
  desk();
  return { ok: true };
}
export async function closeDesk() {
  await clearCookie("desk");
  desk();
}

export async function setBatch(data: FormData) {
  await must();
  const f = z.object({ slug: z.string(), day: z.iso.date(), jars: z.coerce.number().int().min(0).max(500), closed: z.literal("on").optional() }).parse(Object.fromEntries(data));
  const p = bySlug.get(f.slug);
  if (!p || !nextBatches(p, todayIST(), 8).some((b) => b.cook === f.day)) return;
  const closed = f.closed === "on";
  // Never below what is already sold.
  await sql()`insert into lots (id, product, day, capacity, closed) values (${`${f.slug}:${f.day}`}, ${f.slug}, ${f.day}, ${f.jars}, ${closed})
    on conflict (id) do update set capacity = greatest(lots.taken, ${f.jars}), closed = ${closed}`;
  stockChanged();
  desk();
}

export async function moveParcel(data: FormData) {
  await must();
  const id = rowId.parse(data.get("id")), stage = z.enum(stages).parse(data.get("stage"));
  await sql()`update parcels set stage = ${stage} where id = ${id}`;
  desk();
}

export async function judgeReview(data: FormData) {
  await must();
  const id = rowId.parse(data.get("id")), state = z.enum(["shown", "hidden"]).parse(data.get("state"));
  await sql()`update reviews set state = ${state} where id = ${id}`;
  revalidateTag("reviews", { expire: 0 });
  desk();
}

/** A person answers. On WhatsApp the text goes out only here, after someone has read it. */
export async function sendReply(data: FormData) {
  await must();
  const f = z.object({ chat: z.uuid(), draft: rowId.optional(), body: z.string().trim().min(1).max(2000), go: z.enum(["send", "drop"]) }).parse(Object.fromEntries(data));
  const [chat] = await sql()`select channel, contact from chats where id = ${f.chat}`;
  if (!chat) return;
  if (f.draft) {
    // Claim the draft first, so two people pressing Send cannot message the buyer twice.
    const claimed = await sql()`update messages set state = 'dropped' where id = ${f.draft} and chat_id = ${f.chat} and state = 'draft' returning id`;
    if (!claimed.length || f.go === "drop") return desk();
  }
  if (chat.channel === "whatsapp") {
    if (!whatsappReady()) throw new Error("WhatsApp is not connected");
    await sendText(chat.contact, f.body);
  }
  await sql()`insert into messages (chat_id, who, body) values (${f.chat}, 'person', ${f.body})`;
  await sql()`update chats set needs_person = false, updated_at = now() where id = ${f.chat}`;
  desk();
}
