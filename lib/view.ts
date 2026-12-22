import { placeByName } from "@/content/places";
import { products } from "@/content/products";
import type { Lang } from "@/content/types";
import { href } from "@/content/words";

export const foodsFor = (lang: Lang) => products.map((p) => { const { lat, lon } = placeByName.get(p.place)!; return { name: p.name[lang], href: href(lang, `/p/${p.slug}`), lat, lon, from: p.place }; });
export const mapWords: Record<Lang, { town: string; near: string; km: string }> = {
  en: { town: "The town you grew up in", near: "Closest food we can send", km: "{n} km away, {place}" },
  te: { town: "మీరు పెరిగిన ఊరు", near: "దగ్గరలో మేం పంపగలిగేవి", km: "{n} కి.మీ, {place}" },
  hi: { town: "जिस शहर में आप बड़े हुए", near: "सबसे पास का खाना जो हम भेज सकते हैं", km: "{n} किमी, {place}" },
};
