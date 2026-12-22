"use server";

import { z } from "zod";
import { tint } from "@/content/months";
import { bySlug } from "@/content/products";
import { langs } from "@/content/types";
import { todayIST } from "@/lib/dates";
import { validPin } from "@/lib/pincode";
import { priceOn } from "@/lib/price";
import { reply } from "@/lib/server/chat";
import { allow, sql } from "@/lib/server/db";
import { hash, newKey, visitor } from "@/lib/server/session";

const thread = z.object({ id: z.uuid(), key: z.string().max(60) });
export type Thread = z.infer<typeof thread>;
const ask = z.object({ text: z.string().trim().min(1).max(600), lang: z.enum(langs), pin: z.string().refine(validPin).optional(), chat: thread.optional() });
export type Pick = { slug: string; name: string; price: number; tint: string };
export type Answer = { chat: Thread; lang: string; text: string; picks: Pick[]; pin?: string; person: boolean };

async function openChat(t: Thread | undefined): Promise<Thread> {
  if (t && (await sql()`update chats set updated_at = now() where id = ${t.id} and key_hash = ${hash(t.key)} returning id`).length) return t;
  const key = newKey(), [row] = await sql()`insert into chats (key_hash) values (${hash(key)}) returning id`;
  return { id: row.id, key };
}

export async function sendMessage(raw: unknown): Promise<Answer | null> {
  const q = ask.safeParse(raw);
  if (!q.success || !(await allow(`chat:${await visitor()}`, 40, 600))) return null;
  const chat = await openChat(q.data.chat);
  await sql()`insert into messages (chat_id, who, body) values (${chat.id}, 'buyer', ${q.data.text})`;
  const r = await reply(q.data.text, q.data.lang, q.data.pin);
  await sql()`insert into messages (chat_id, who, body, picks) values (${chat.id}, 'assistant', ${r.text}, ${r.picks})`;
  if (r.wantsPerson) await sql()`update chats set needs_person = true where id = ${chat.id}`;
  const today = todayIST();
  return { chat, lang: r.lang, text: r.text, pin: r.wish.pin, person: r.wantsPerson, picks: r.picks.map((slug) => { const p = bySlug.get(slug)!; return { slug, name: p.name[r.lang], price: priceOn(p, today), tint: tint(slug) }; }) };
}

/** What a person at the desk has written since the last look. */
export async function readPerson(raw: unknown, after: string): Promise<{ id: string; body: string }[]> {
  const t = thread.safeParse(raw);
  if (!t.success || !/^\d{1,18}$/.test(after)) return [];
  return (await sql()`select m.id::text, m.body from messages m join chats c on c.id = m.chat_id where c.id = ${t.data.id} and c.key_hash = ${hash(t.data.key)} and m.who = 'person' and m.id > ${after} order by m.id`) as { id: string; body: string }[];
}
