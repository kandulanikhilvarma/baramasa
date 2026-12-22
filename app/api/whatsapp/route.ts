import { after } from "next/server";
import { scriptOf } from "@/lib/concierge";
import { transcribe } from "@/lib/server/ai";
import { reply } from "@/lib/server/chat";
import { sql } from "@/lib/server/db";
import { hash, newKey } from "@/lib/server/session";
import { incoming, signedByMeta, verifyToken, voiceNote, whatsappReady, type Incoming } from "@/lib/server/whatsapp";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  return q.get("hub.mode") === "subscribe" && verifyToken(q.get("hub.verify_token")) ? new Response(q.get("hub.challenge")) : new Response("no", { status: 403 });
}

/** Meta gives up on slow answers, so it gets a 200 first and the work follows. */
export async function POST(req: Request) {
  if (!whatsappReady()) return new Response("not connected", { status: 503 });
  const raw = await req.text();
  if (!signedByMeta(raw, req.headers.get("x-hub-signature-256"))) return new Response("bad signature", { status: 401 });
  const messages = incoming(JSON.parse(raw));
  after(() => Promise.all(messages.map((m) => draft(m).catch((error) => console.error("message not drafted", m.id, error)))));
  return new Response("ok");
}

/** Writes an answer for a person to read. Nothing is sent from here. */
async function draft(m: Incoming) {
  const db = sql();
  const [chat] = await db`insert into chats (key_hash, channel, contact) values (${hash(newKey())}, 'whatsapp', ${m.from}) on conflict (contact) do update set updated_at = now() returning id`;
  // Meta repeats messages. The first copy wins.
  const [mine] = await db`insert into messages (chat_id, outside_id, who, body) values (${chat.id}, ${m.id}, 'buyer', ${m.text?.body ?? `[${m.type}]`}) on conflict (outside_id) do nothing returning id`;
  if (!mine) return;
  const text = m.text?.body ?? (m.audio ? await voiceNote(m.audio.id).then(transcribe).catch((error) => { console.error("voice note not read", error); return null; }) : null);
  if (!text) return void (await db`update chats set needs_person = true where id = ${chat.id}`);
  if (!m.text) await db`update messages set body = ${text} where id = ${mine.id}`;
  const r = await reply(text.slice(0, 600), scriptOf(text) ?? "en");
  await db`insert into messages (chat_id, who, state, body, picks) values (${chat.id}, 'assistant', 'draft', ${r.text}, ${r.picks})`;
  if (r.wantsPerson) await db`update chats set needs_person = true where id = ${chat.id}`;
}
