import Link from "next/link";
import { notFound } from "next/navigation";
import { Buy } from "@/components/buy";
import { ContactForm } from "@/components/forms";
import { Passport, Tile } from "@/components/tile";
import { Heat, Jar, Veg } from "@/components/ui";
import { makerBySlug } from "@/content/makers";
import { tint } from "@/content/months";
import { bySlug, products } from "@/content/products";
import { langs, type Lang } from "@/content/types";
import { fill, href, words } from "@/content/words";
import { nextBatches, status } from "@/lib/batches";
import { inr, monthName, monthOf, todayIST } from "@/lib/dates";
import { priceDrop, priceOn } from "@/lib/price";
import { stock as readStock } from "@/lib/server/db";
import { shownReviews } from "@/lib/server/reviews";
import { meta, site } from "@/lib/site";

export const revalidate = 300;
export const generateStaticParams = () => langs.flatMap((lang) => products.map((p) => ({ lang, slug: p.slug })));
type Props = { params: Promise<{ lang: Lang; slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { lang, slug } = await params, p = bySlug.get(slug);
  return p ? { ...meta(lang, `/p/${slug}`, p.name[lang], p.line[lang]) } : {};
}

export default async function ProductPage({ params }: Props) {
  const { lang, slug } = await params, p = bySlug.get(slug);
  if (!p) notFound();
  const t = words[lang], today = todayIST(), [stock, reviews] = await Promise.all([readStock(), shownReviews(slug)]);
  const maker = makerBySlug.get(p.maker)!, price = priceOn(p, today), drop = priceDrop(p, today);
  const batches = nextBatches(p, today, 3).map((b) => ({ ...b, state: status(b, stock[b.id], today), left: stock[b.id]?.left ?? b.jars }));
  const bookable = batches.filter((b) => b.state !== "waiting"), waiting = !bookable.length, opens = monthName(monthOf(batches[0].cook), lang);
  const near = products.filter((x) => x.slug !== slug && x.months.some((m) => p.months.includes(m))).sort((a, b) => a.months.length - b.months.length).slice(0, 4);
  const others = langs.filter((l) => l !== lang).map((l) => [l, p.name[l]] as const).filter(([, n]) => n !== p.name[lang]);
  const ld = {
    "@context": "https://schema.org", "@type": "Product", name: p.name.en, description: p.line.en, image: `${site.url}/jars/${slug}-640.webp`, brand: { "@type": "Brand", name: maker.name },
    offers: { "@type": "Offer", price, priceCurrency: "INR", availability: `https://schema.org/${waiting ? "PreOrder" : "MadeToOrder"}`, url: `${site.url}${href(lang, `/p/${slug}`)}` },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <div className="wrap grid gap-x-14 gap-y-8 pt-[clamp(4rem,7vw,6rem)] md:grid-cols-[1.05fr_1fr]">
        <div className="md:sticky md:top-6 md:self-start">
          <div className="tile" style={{ background: tint(slug) }}><Jar slug={slug} eager alt="" sizes="(max-width: 48rem) 92vw, 600px" className="mx-auto h-auto w-[92%]" /></div>
        </div>
        <div className="md:pt-3">
          <h1>{p.name[lang]}</h1>
          <p className="mt-2 font-[system-ui] text-soft">{others.map(([l, n], i) => <span key={l} lang={l}>{i > 0 && ", "}{n}</span>)}</p>
          <p className="mt-4 text-[1.2rem] leading-snug"><Veg label="Vegetarian" /> {p.line[lang]}</p>
          <p className="mt-2"><Link className="link inline-flex min-h-11 items-center" href={href(lang, `/makers/${maker.slug}`)}>{fill(t.item.by, { maker: `${maker.name}, ${p.place}` })}</Link></p>
          <p className="mt-3 flex flex-wrap items-baseline gap-x-3"><strong className="font-serif text-[2.4rem] leading-none font-normal tabular-nums">{inr(price)}</strong><span>{p.size}</span>{drop && <span className="text-leaf">{fill(t.card.drop, { old: drop.lowestBefore })}</span>}</p>
          <p className="mt-1 text-[0.95rem] text-soft">{t.item.price}</p>
          <div className="mt-7">
            {waiting ? (
              <div className="rounded-[22px] bg-mint p-6">
                <h2 className="text-[1.7rem]">{fill(t.item.queueTitle, { month: opens })}</h2>
                <p className="mt-2 mb-4">{t.item.queueSub}</p>
                <ContactForm product={slug} lang={lang} t={{ contact: t.item.contact, consent: t.item.consent, go: t.item.queueGo, done: t.item.queued }} />
              </div>
            ) : (
              <Buy slug={slug} lang={lang} zone={maker.zone} shelfDays={p.shelfDays} batches={bookable} cartHref={href(lang, "/cart")} pin={t.pin}
                t={{ choose: t.item.choose, qty: t.item.qty, less: t.item.less, more: t.item.more, add: t.item.add, added: t.item.added, goCart: t.item.goCart, needPin: t.item.needPin, fresh: t.item.fresh, stale: t.item.stale, cooked: t.card.cooked, cookedOnly: t.card.cookedOnly, left: t.card.left, few: t.card.few, full: fill(t.card.few, { n: 0 }) }} />
            )}
          </div>
          <a className="link inline-flex min-h-11 items-center" href={`https://wa.me/?text=${encodeURIComponent(`${p.name[lang]}, ${inr(price)}. ${site.url}${href(lang, `/p/${slug}`)}`)}`} rel="noreferrer" target="_blank">{t.item.share}</a>
          {p.modes.length > 0 && <ul className="mt-4 flex flex-wrap gap-2">{p.modes.map((m) => <li key={m} className="rounded-full bg-mint px-3.5 py-1 text-[0.95rem]">{t.modes[m]}</li>)}</ul>}
          {p.heat > 0 && <p className="mt-4 flex items-center gap-3">{t.item.heat} <Heat p={p} label={fill(t.item.heatOf, { n: p.heat })} /></p>}
        </div>
      </div>

      <div className="wrap band grid gap-x-16 gap-y-10 md:grid-cols-2">
        <div className="grid content-start gap-9">
          <section><h2 className="text-[2rem]">{t.item.story}</h2><p className="mt-3 max-w-[56ch]" lang="en">{p.story}</p></section>
          <section><h2 className="text-[2rem]">{t.item.store}</h2><p className="mt-3 max-w-[56ch]" lang="en">{p.store}</p></section>
          <section><h2 className="text-[2rem]">{t.item.uses}</h2><ul className="mt-3 list-disc space-y-1 pl-5" lang="en">{p.uses.map((u) => <li key={u}>{u}</li>)}</ul></section>
        </div>
        <section>
          <h2 className="mb-5 text-[2rem]">{t.item.papers}</h2>
          <Passport p={p} lang={lang} cook={batches[0].cook} />
          {p.gi && <p className="mt-4 text-[0.95rem]">{fill(t.item.gi, { name: p.gi.name })}. <a className="link" href={p.gi.source}>{t.item.source}</a></p>}
        </section>
      </div>

      <section className="wrap pb-16">
        <h2 className="text-[2rem]">{t.item.reviews}</h2>
        {reviews.length ? (
          <ul className="mt-5 grid gap-6 md:grid-cols-3">{reviews.map((r) => <li key={r.id}><p aria-label={`${r.stars} / 5`} className="text-[1.2rem] text-kokum">{"★".repeat(r.stars)}<span className="opacity-30">{"★".repeat(5 - r.stars)}</span></p><p className="mt-1">{r.body}</p><p className="mt-1 text-soft">{r.name}</p></li>)}</ul>
        ) : <p className="mt-3 text-soft">{t.item.noReviews}</p>}
      </section>

      <section className="wrap pb-24">
        <h2 className="mb-7 text-[2rem]">{t.item.near}</h2>
        <div className="grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-4 md:gap-x-5">{near.map((x) => <Tile key={x.slug} p={x} lang={lang} today={today} stock={stock} />)}</div>
      </section>
    </>
  );
}
