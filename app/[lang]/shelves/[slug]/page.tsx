import { notFound } from "next/navigation";
import { Tile } from "@/components/tile";
import { bySlug } from "@/content/products";
import { shelfBySlug } from "@/content/shelves";
import type { Lang } from "@/content/types";
import { todayIST } from "@/lib/dates";
import { stock as readStock } from "@/lib/server/db";
import { meta } from "@/lib/site";

type Props = { params: Promise<{ lang: Lang; slug: string }>; searchParams: Promise<{ of?: string | string[] }> };
async function read({ params, searchParams }: Props) {
  const { slug } = await params, { of } = await searchParams, shelf = shelfBySlug.get(slug);
  if (shelf) return shelf;
  // A shared shelf is only a list of known foods, so nobody can put their own words on our page.
  const items = slug === "ours" ? [...new Set(String(of ?? "").split("."))].filter((s) => bySlug.has(s)).slice(0, 6) : [];
  return items.length ? { slug, title: "A shelf someone made for you", by: "", why: "Picked by the person who sent you the link.", items: items.map((s) => ({ slug: s, note: "" })) } : null;
}
export async function generateMetadata(props: Props) {
  const { lang } = await props.params, s = await read(props);
  return s ? { ...meta(lang, `/shelves/${s.slug}`, s.title, s.why), ...(s.slug === "ours" && { robots: { index: false } }) } : {};
}
export default async function ShelfPage(props: Props) {
  const { lang } = await props.params, s = await read(props);
  if (!s) notFound();
  const today = todayIST(), stock = await readStock();
  return (
    <div className="wrap pt-[clamp(4.5rem,8vw,7rem)] pb-24">
      <h1 className="max-w-[18ch]">{s.title}</h1>
      <p className="mt-4 max-w-[52ch] text-[1.2rem]">{s.why}</p>
      {s.by && <p className="mt-2 text-soft">{s.by}</p>}
      <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-5">
        {s.items.map((i) => <div key={i.slug}><Tile p={bySlug.get(i.slug)!} lang={lang} today={today} stock={stock} />{i.note && <p className="mt-3 border-t border-line pt-3">{i.note}</p>}</div>)}
      </div>
    </div>
  );
}
