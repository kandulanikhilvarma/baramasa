import type { MetadataRoute } from "next";
import { makers } from "@/content/makers";
import { products } from "@/content/products";
import { shelves } from "@/content/shelves";
import { langs } from "@/content/types";
import { href } from "@/content/words";
import { site } from "@/lib/site";

const paths = ["/", "/shop", "/season", "/map", "/gifts", "/ask", "/how", "/makers", "/shelves", "/tastings", "/plans", "/help", "/terms", "/privacy", "/licences", "/credits", ...products.map((p) => `/p/${p.slug}`), ...makers.map((m) => `/makers/${m.slug}`), ...shelves.map((s) => `/shelves/${s.slug}`)];
export default function sitemap(): MetadataRoute.Sitemap {
  return paths.map((p) => ({ url: site.url + href("en", p), alternates: { languages: Object.fromEntries(langs.map((l) => [`${l}-IN`, site.url + href(l, p)])) } }));
}
