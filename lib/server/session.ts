import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters");
  return s;
}
export const newKey = () => randomBytes(24).toString("base64url");
export const hash = (s: string) => createHash("sha256").update(s).digest("hex");
export const same = (a: string, b: string) => {
  const x = Buffer.from(hash(a)), y = Buffer.from(hash(b));
  return timingSafeEqual(x, y);
};
export const stamp = (purpose: string, value: string) => createHmac("sha256", secret()).update(`${purpose}\n${value}`).digest("base64url");

export function seal(purpose: string, value: string, seconds: number, now = Date.now()): string {
  const body = `${Buffer.from(value).toString("base64url")}.${Math.floor(now / 1000) + seconds}`;
  return `${body}.${stamp(purpose, body)}`;
}
export function unseal(purpose: string, token: string | undefined, now = Date.now()): string | null {
  const [value, until, sig] = token?.split(".") ?? [];
  if (!value || !until || !sig || !same(sig, stamp(purpose, `${value}.${until}`))) return null;
  return Number(until) * 1000 > now ? Buffer.from(value, "base64url").toString() : null;
}

const options = (seconds: number) => ({ httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: seconds });

export async function setCookie(name: string, value: string, seconds: number) {
  (await cookies()).set(name, seal(name, value, seconds), options(seconds));
}
export async function readCookie(name: string) {
  return unseal(name, (await cookies()).get(name)?.value);
}
export const clearCookie = async (name: string) => void (await cookies()).delete(name);

export const currentUser = () => readCookie("me");
export const isDesk = async () => (await readCookie("desk")) === "yes";

/** A daily fingerprint for rate limits. The address itself is never stored. */
export async function visitor(): Promise<string> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  return stamp(`visitor:${new Date().toISOString().slice(0, 10)}`, ip).slice(0, 22);
}
