import Link from "next/link";
import { ShelfMaker } from "@/components/shelf-maker";
import { Jar } from "@/components/ui";
import { tint } from "@/content/months";
import { bySlug, products } from "@/content/products";
import { shelves } from "@/content/shelves";
import { href, words } from "@/content/words";
import { meta, site, type LangParams } from "@/lib/site";

export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return meta(lang, "/shelves", words[lang].footer.shelves, "Short lists with a reason. Make one and send it to your family group.");
}
export default async function Shelves({ params }: LangParams) {
  const { lang } = await params;
  return (
    <div className="wrap pt-[clamp(4.5rem,8vw,7rem)] pb-24">
      <h1>Shelves with a reason</h1>
      <p className="mt-4 max-w-[52ch] text-soft">A few foods that belong together, and why. Guest curators get a page like these. Until there are guests, the house fills in.</p>
      <ul className="mt-12 grid gap-10 md:grid-cols-3">
        {shelves.map((s) => (
          <li key={s.slug}>
            <Link href={href(lang, `/shelves/${s.slug}`)} className="group block">
              <span className="grid grid-cols-2 overflow-hidden rounded-[22px]">{s.items.slice(0, 4).map((i) => <span key={i.slug} style={{ background: tint(i.slug) }}><Jar slug={i.slug} sizes="180px" className="h-auto w-full" /></span>)}</span>
              <span className="mt-3 block font-serif text-[1.6rem] leading-tight decoration-2 underline-offset-4 group-hover:underline">{s.title}</span>
              <span className="mt-1 block leading-snug text-soft">{s.why}</span>
            </Link>
          </li>
        ))}
      </ul>
      <section className="mt-20 rounded-[28px] bg-mint p-6 md:p-10">
        <h2>Make a shelf for the family group</h2>
        <p className="mt-3 mb-6 max-w-[50ch]">Tick up to six foods. You get a link that opens the same shelf for anyone. No account, and nothing is stored.</p>
        <ShelfMaker base={`${site.url}${href(lang, "/shelves/ours")}`} foods={products.map((p) => ({ slug: p.slug, name: bySlug.get(p.slug)!.name[lang] }))} />
      </section>
    </div>
  );
}
