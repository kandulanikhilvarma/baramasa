import "server-only";
import { createHmac } from "node:crypto";
import { z } from "zod";
import { same } from "./session";

const env = () => ({ token: process.env.WHATSAPP_TOKEN, phone: process.env.WHATSAPP_PHONE_ID, app: process.env.WHATSAPP_APP_SECRET, verify: process.env.WHATSAPP_VERIFY_TOKEN });
export const whatsappReady = () => Object.values(env()).every(Boolean);

export const signedByMeta = (raw: string, header: string | null) => {
  const { app } = env();
  return Boolean(app && header && same(header, `sha256=${createHmac("sha256", app).update(raw).digest("hex")}`));
};
export const verifyToken = (token: string | null) => Boolean(env().verify && token && same(token, env().verify!));

const message = z.object({ id: z.string(), from: z.string(), type: z.string(), text: z.object({ body: z.string() }).optional(), audio: z.object({ id: z.string() }).optional() });
const payload = z.object({ entry: z.array(z.object({ changes: z.array(z.object({ value: z.object({ messages: z.array(message).optional() }) })) })) });
export type Incoming = z.infer<typeof message>;

export const incoming = (body: unknown): Incoming[] => {
  const p = payload.safeParse(body);
  return p.success ? p.data.entry.flatMap((e) => e.changes.flatMap((c) => c.value.messages ?? [])) : [];
};

const graph = "https://graph.facebook.com/v23.0";
export async function voiceNote(mediaId: string): Promise<Blob> {
  const auth = { authorization: `Bearer ${env().token}` };
  const info = await fetch(`${graph}/${encodeURIComponent(mediaId)}`, { headers: auth, signal: AbortSignal.timeout(8000) });
  if (!info.ok) throw new Error(`voice note lookup answered ${info.status}`);
  const { url } = z.object({ url: z.url() }).parse(await info.json());
  if (!/(^|\.)(fbsbx|facebook|whatsapp)\.(com|net)$/.test(new URL(url).hostname)) throw new Error("voice note is not on a Meta host");
  const file = await fetch(url, { headers: auth, signal: AbortSignal.timeout(15_000) });
  if (!file.ok) throw new Error(`voice note download answered ${file.status}`);
  return file.blob();
}
export async function sendText(to: string, body: string) {
  const res = await fetch(`${graph}/${env().phone}/messages`, {
    method: "POST", headers: { authorization: `Bearer ${env().token}`, "content-type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body: body.slice(0, 4000) } }), signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`WhatsApp answered ${res.status}`);
}
