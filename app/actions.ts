"use server";

import { z } from "zod";
import { bySlug } from "@/content/products";
import { allow, sql } from "@/lib/server/db";
import { visitor } from "@/lib/server/session";

export type FormState = { ok?: boolean; error?: string } | null;

const contact = z.string().trim().max(120).transform((s) => s.toLowerCase()).pipe(z.union([z.email(), z.string().transform((s) => s.replace(/[\s-]/g, "").replace(/^(\+?91|0)(?=\d{10}$)/, "")).pipe(z.string().regex(/^[6-9]\d{9}$/))]));
const form = z.object({ contact, consent: z.literal("yes"), lang: z.enum(["en", "te", "hi"]).catch("en"), product: z.string().optional() });

async function signUp(data: FormData, save: (f: z.infer<typeof form>) => Promise<unknown>): Promise<FormState> {
  const f = form.safeParse(Object.fromEntries(data));
  if (!f.success) return { error: "Write a ten-digit mobile number or an email address, and tick the box." };
  try {
    if (!(await allow(`form:${await visitor()}`, 8, 600))) return { error: "Too many tries. Wait ten minutes." };
    await save(f.data);
    return { ok: true };
  } catch (error) {
    console.error("sign-up failed", error);
    return { error: "That did not save. Try again in a minute." };
  }
}

export const joinQueue = async (_: FormState, data: FormData) =>
  signUp(data, async (f) => {
    if (!f.product || !bySlug.has(f.product)) throw new Error("unknown product");
    await sql()`insert into waiting (product, contact, lang) values (${f.product}, ${f.contact}, ${f.lang}) on conflict (product, contact) do update set consent_at = now()`;
  });
export const joinCircle = async (_: FormState, data: FormData) =>
  signUp(data, (f) => sql()`insert into circle (contact, lang) values (${f.contact}, ${f.lang}) on conflict (contact) do update set consent_at = now()`);
