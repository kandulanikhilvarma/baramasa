import Link from "next/link";
import { ContactForm } from "@/components/forms";
import { Film } from "@/components/film";
import { Hero } from "@/components/hero";
import { TasteMap } from "@/components/map";
import { Season } from "@/components/season";
import { batchState, Passport, Tile } from "@/components/tile";
import { Jar } from "@/components/ui";
import { nextFestivals } from "@/content/festivals";
import { months } from "@/content/months";
import { placeByName, places } from "@/content/places";
import { bySlug, products } from "@/content/products";
import { fill, href, words } from "@/content/words";
import { nextBatches } from "@/lib/batches";
import { daysBetween, fmtLong, monthName, monthOf, todayIST } from "@/lib/dates";
import { stock as readStock } from "@/lib/server/db";
import { meta, type LangParams } from "@/lib/site";
import { foodsFor, mapWords } from "@/lib/view";

export const revalidate = 300;
export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return { ...meta(lang, "/", "Baramasa: food from small Indian kitchens, in its month", words[lang].hero.sub), title: { absolute: "Baramasa: food from small Indian kitchens, in its month" } };
}

export default async function Home({ params }: LangParams) {
  const { lang } = await params, t = words[lang], today = todayIST(), stock = await readStock(), now = monthOf(today);
  const hero = months.map((m, i) => {
    const p = bySlug.get(m.slug)!, s = batchState(p, lang, today, stock), inMonth = s.s === "waiting";
    return { ...m, long: monthName(i + 1, lang), short: monthName(i + 1, lang, "short"), name: p.name[lang], when: s.when, go: inMonth ? fill(t.hero.queue, { month: monthName(monthOf(s.b.cook), lang) }) : `${s.when}. ${t.hero.see}`, href: href(lang, `/p/${p.slug}`) };
  });
  const soon = products.map((p) => ({ p, b: nextBatches(p, today, 1)[0] })).filter(({ p }) => p.slug !== months[now - 1].slug)
    .sort((a, b) => a.p.months.length - b.p.months.length || a.b.cook.localeCompare(b.b.cook)).filter(({ b }) => daysBetween(today, b.cook) <= 14).slice(0, 5).map((x) => x.p);
  const sample = bySlug.get("ariselu")!, festival = nextFestivals(today, 1)[0];
  const { sub, ask, find, speak, listening, noSpeech, inJar, months: pick, hold } = t.hero;

  return (
    <>
      <Hero months={hero} now={now} start={lang} action={href(lang, "/shop")} t={{ sub, ask, find, speak, listening, noSpeech, inJar, months: pick, hold }} />

      <Film t={t.film} />

      <section className="wrap band">
        <h2>{t.home.batches}</h2>
        <p className="mt-3 max-w-[52ch] text-soft">{t.home.batchesSub}</p>
        <ul className="mt-6 flex flex-wrap gap-2">
          {(["sattvic", "jain", "vrat", "vegan"] as const).map((m) => <li key={m}><Link className="chip" href={href(lang, `/shop?diet=${m}`)} prefetch={false}>{t.modes[m]}</Link></li>)}
        </ul>
        <div className="mt-9 grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-4 md:gap-x-5">
          {soon.map((p, i) => <div key={p.slug} className={i ? "" : "col-span-2 md:row-span-2"}><Tile p={p} lang={lang} today={today} stock={stock} big={!i} /></div>)}
        </div>
        <Link href={href(lang, "/shop")} className="btn btn-dark mt-10">{t.home.all}</Link>
      </section>

      <section className="wrap pb-[clamp(3.5rem,7vw,6.5rem)]">
        <div className="mb-8 grid items-end gap-4 md:grid-cols-2 md:gap-12">
          <h2>{t.home.season}</h2>
          <p className="max-w-[52ch] text-soft">{t.home.seasonSub}</p>
        </div>
        <Season lang={lang} today={today} limit={7} />
        <Link href={href(lang, "/season")} className="btn btn-line mt-7">{t.home.seasonAll}</Link>
      </section>

      <section className="on-dark band bg-leaf text-[#EFF6EC]">
        <div className="wrap">
          <TasteMap places={places} foods={foodsFor(lang)} start={placeByName.has("Atreyapuram") ? "Atreyapuram" : places[0].name} t={mapWords[lang]}>
            <h2 className="max-w-[14ch]">{t.home.map}</h2>
            <p className="mt-4 max-w-[46ch] text-mint">{t.home.mapSub}</p>
          </TasteMap>
        </div>
      </section>

      <section className="wrap band grid items-center gap-x-16 gap-y-8 md:grid-cols-2">
        <div className="md:order-2">
          <h2>{t.home.papers}</h2>
          <p className="mt-4 max-w-[50ch] text-soft">{t.home.papersSub}</p>
        </div>
        <Passport p={sample} lang={lang} cook={nextBatches(sample, today, 1)[0].cook} />
      </section>

      <section className="bg-haldi">
        <div className="wrap band grid items-center gap-x-14 gap-y-9 md:grid-cols-2">
          <div>
            <h2>{t.home.talk}</h2>
            <p className="mt-4 max-w-[46ch]">{t.home.talkSub}</p>
            <Link href={href(lang, "/ask")} className="btn btn-dark mt-7">{t.home.talkGo}</Link>
          </div>
          <ul className="grid gap-2.5">
            {t.chat.tries.map((q, i) => <li key={q} className={i % 2 ? "justify-self-end" : ""}><Link prefetch={false} href={href(lang, `/ask?q=${encodeURIComponent(q)}`)} className="inline-flex min-h-12 items-center rounded-[1.3rem] bg-paper px-5 py-2 leading-snug hover:underline">{q}</Link></li>)}
          </ul>
        </div>
      </section>

      <section className="wrap band grid items-center gap-x-14 gap-y-8 md:grid-cols-[1.1fr_1fr]">
        <div>
          {festival && <h2>{fill(t.home.gift, { festival: festival.name[lang] })}</h2>}
          {festival && <p className="mt-4 text-[1.2rem]">{fmtLong(festival.day, lang)}. {fill(t.home.days, { n: daysBetween(today, festival.day) })}.</p>}
          <p className="mt-2 max-w-[48ch] text-soft">{t.home.giftSub}</p>
          <Link href={href(lang, "/gifts")} className="btn mt-7">{t.home.giftGo}</Link>
        </div>
        <div className="flex justify-center" aria-hidden="true">
          <div className="w-1/2 -rotate-3 rounded-[22px] bg-[#E9B44C]"><Jar slug="ariselu" className="h-auto w-full" /></div>
          <div className="-ml-6 mt-14 w-1/2 rotate-2 rounded-[22px] bg-[#DCC08A]"><Jar slug="til-ladoo" className="h-auto w-full" /></div>
        </div>
      </section>

      <section className="bg-mint">
        <div className="wrap band grid gap-x-14 gap-y-7 md:grid-cols-2">
          <div><h2>{t.home.circle}</h2><p className="mt-4 max-w-[44ch]">{t.home.circleSub}</p></div>
          <ContactForm lang={lang} t={{ contact: t.item.contact, consent: t.item.consent, go: t.home.circleGo, done: t.item.queued }} />
        </div>
      </section>
    </>
  );
}
