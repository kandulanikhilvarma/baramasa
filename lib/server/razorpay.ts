import "server-only";
import { createHmac } from "node:crypto";
import { same } from "./session";

const id = () => process.env.RAZORPAY_KEY_ID, secret = () => process.env.RAZORPAY_KEY_SECRET;

/** Only test keys are accepted. Taking real money needs a registered business first. */
export const razorpayReady = () => Boolean(id()?.startsWith("rzp_test_") && secret());

export async function createCharge(orderId: string, rupees: number): Promise<{ id: string; key: string }> {
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { authorization: `Basic ${Buffer.from(`${id()}:${secret()}`).toString("base64")}`, "content-type": "application/json" },
    body: JSON.stringify({ amount: rupees * 100, currency: "INR", receipt: orderId, notes: { order: orderId } }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Razorpay answered ${res.status}`);
  return { id: (await res.json()).id, key: id()! };
}

const sign = (body: string, key: string) => createHmac("sha256", key).update(body).digest("hex");
export const signedWebhook = (raw: string, signature: string | null) => {
  const key = process.env.RAZORPAY_WEBHOOK_SECRET;
  return Boolean(key && signature && same(signature, sign(raw, key)));
};
