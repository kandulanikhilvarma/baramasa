import { z } from "zod";
import { kinds, modes } from "./types";

const text = z.object({ en: z.string().min(2), te: z.string().min(2), hi: z.string().min(2) });
export type Text = z.infer<typeof text>;

export const productSchema = z.object({
  slug: z.string().regex(/^[a-z-]+$/),
  name: text,
  line: text,
  /** Other spellings and names people type. */
  aka: z.array(z.string()).min(1),
  maker: z.string(),
  place: z.string(),
  kind: z.enum(kinds),
  modes: z.array(z.enum(modes)),
  heat: z.number().int().min(0).max(5),
  ingredients: z.array(z.string()).min(1),
  allergens: z.array(z.string()),
  story: z.string().min(80),
  store: z.string().min(20),
  uses: z.array(z.string()).min(2),
  size: z.string(),
  /** Every price with the day it started, oldest first. Needed for the 30-day lowest price rule. */
  prices: z.array(z.object({ from: z.iso.date(), inr: z.number().int().positive() })).min(1),
  shelfDays: z.number().int().min(5),
  /** Months it is cooked in, 1 to 12. */
  months: z.array(z.number().int().min(1).max(12)).min(1),
  /** Cooking day (0 is Sunday), weeks between batches, and jars in a batch. */
  batch: z.object({ weekday: z.number().int().min(0).max(6), everyWeeks: z.number().int().min(1).max(4), jars: z.number().int().positive() }),
  gi: z.object({ name: z.string(), source: z.url() }).optional(),
});
export type Product = z.infer<typeof productSchema>;

export const makerSchema = z.object({
  slug: z.string().regex(/^[a-z-]+$/),
  name: z.string(),
  place: z.string(),
  /** First two digits of the pincode food ships from. */
  zone: z.string().regex(/^[1-9]\d$/),
  speaks: z.array(z.string()).min(1),
  about: z.string().min(80),
  how: z.string().min(40),
});
export type Maker = z.infer<typeof makerSchema>;
