import { z } from "zod";
import { cardLangs } from "@/content/cards";
import { langs, modes } from "@/content/types";
import { validPin } from "./pincode";

const day = z.iso.date();
const qty = z.number().int().min(1).max(20);
export const itemSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("jar"), slug: z.string().max(40), day, qty }),
  z.object({ kind: z.literal("seat"), slug: z.string().max(40), day, qty }),
  z.object({ kind: z.literal("plan"), mode: z.enum([...modes, "any"]), months: z.union([z.literal(3), z.literal(6), z.literal(12)]), qty: z.literal(1) }),
]);
export type Item = z.infer<typeof itemSchema>;

export const giftSchema = z.object({ lang: z.enum(cardLangs), text: z.string().trim().max(240), hide: z.boolean(), by: z.string().max(20).optional() });
export type Gift = z.infer<typeof giftSchema>;

export const orderSchema = z.object({
  lang: z.enum(langs),
  parcels: z.array(z.object({
    name: z.string().trim().min(2).max(60),
    phone: z.string().trim().regex(/^[6-9]\d{9}$/),
    address: z.string().trim().min(8).max(200),
    pin: z.string().refine(validPin),
    gift: giftSchema.optional(),
    items: z.array(itemSchema).min(1).max(20),
  })).min(1).max(10),
});
export type OrderInput = z.infer<typeof orderSchema>;
