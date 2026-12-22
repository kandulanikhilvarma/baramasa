import { z } from "zod";
import { markPaid } from "@/lib/server/orders";
import { signedWebhook } from "@/lib/server/razorpay";

const event = z.object({ event: z.string(), payload: z.object({ payment: z.object({ entity: z.object({ id: z.string(), amount: z.number().int(), currency: z.literal("INR"), notes: z.object({ order: z.uuid() }) }) }) }) });

/** Razorpay may send the same event more than once. pay_order answers the same way each time. */
export async function POST(req: Request) {
  const raw = await req.text();
  if (!signedWebhook(raw, req.headers.get("x-razorpay-signature"))) return new Response("bad signature", { status: 401 });
  const body = event.safeParse(JSON.parse(raw));
  if (!body.success || body.data.event !== "payment.captured") return Response.json({ ignored: true });
  const p = body.data.payload.payment.entity;
  if (p.amount % 100) return Response.json({ outcome: "wrong_amount" });
  return Response.json({ outcome: await markPaid(p.notes.order, `razorpay:${p.id}`, "razorpay", p.amount / 100) });
}
