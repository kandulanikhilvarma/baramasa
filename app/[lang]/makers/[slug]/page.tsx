import { notFound } from "next/navigation";
import { Tile } from "@/components/tile";
import { makerBySlug, makers } from "@/content/makers";
import { products } from "@/content/products";
import { langs, type Lang } from "@/content/types";
import { todayIST } from "@/lib/dates";
import { stock as readStock } from "@/lib/server/db";
import { meta } from "@/lib/site";

export const revalidate = 300;
export const generateStaticParams = () => langs.flatMap((lang) => makers.map((m) => ({ lang, slug: m.slug })));
type Props = { params: Promise<{ lang: Lang; slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { lang, slug } = await params, m = makerBySlug.get(slug);
  return m ? meta(lang, `/makers/${slug}`, `${m.name}, ${m.place}`, m.about) : {};
}
export default async function MakerPage({ params }: Props) {
  const { lang, slug } = await params, m = makerBySlug.get(slug);
  if (!m) notFound();
  const today = todayIST(), stock = await readStock();
  return (
    <div className="wrap pt-[clamp(4.5rem,8vw,7rem)] pb-24">
      <p className="mb-4 inline-block rounded-full bg-haldi px-4 py-1">Sample kitchen</p>
      <h1>{m.name}</h1>
      <div className="mt-8 grid gap-x-16 gap-y-6 md:grid-cols-2">
        <p className="text-[1.25rem] leading-relaxed">{m.about}</p>
        <div><p>{m.how}</p><p className="mt-4 text-soft">Speaks {m.speaks.join(", ")}. Ships from {m.place}.</p></div>
      </div>
      <div className="mt-14 grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-4 md:gap-x-5">{products.filter((p) => p.maker === slug).map((p) => <Tile key={p.slug} p={p} lang={lang} today={today} stock={stock} />)}</div>
    </div>
  );
}
