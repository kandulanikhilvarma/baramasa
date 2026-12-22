/** Kept free of the schema library, which would add 90 KB to every page. */
import type { Maker, Product, Text } from "./schema";

export const langs = ["en", "te", "hi"] as const;
export type Lang = (typeof langs)[number];

export const kinds = ["pickle", "sweet", "snack", "pantry", "drink"] as const;
export type Kind = (typeof kinds)[number];

export const modes = ["sattvic", "jain", "vrat", "vegan"] as const;
export type Mode = (typeof modes)[number];

export type { Maker, Product, Text };
export type Place = { name: string; lat: number; lon: number; food: string; label?: [number, number, ("start" | "end")?] };
