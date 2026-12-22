import type { Metadata } from "next";
import { langs, type Lang } from "@/content/types";
import { href } from "@/content/words";

const host = process.env.SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
export const site = { url: host.replace(/\/$/, ""), name: "Baramasa", repo: "https://github.com/kandulanikhilvarma/baramasa", studio: "https://ruruma.me" };

export function meta(lang: Lang, path: string, title: string, description: string): Metadata {
  return {
    title, description,
    alternates: { canonical: href(lang, path), languages: { ...Object.fromEntries(langs.map((l) => [`${l}-IN`, href(l, path)])), "x-default": path } },
    openGraph: { title, description, url: href(lang, path), siteName: site.name, type: "website", locale: `${lang}_IN` },
  };
}
export type LangParams = { params: Promise<{ lang: Lang }> };
