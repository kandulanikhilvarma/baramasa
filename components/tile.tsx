import Link from "next/link";
import { makerBySlug } from "@/content/makers";
import { tint } from "@/content/months";
import type { Lang, Product } from "@/content/types";
import { fill, href, words } from "@/content/words";
import { nextBatches, status, type Stock } from "@/lib/batches";
import { fmtDay, inr, monthName, monthOf, type Day } from "@/lib/dates";
import { priceDrop, priceOn } from "@/lib/price";
import { Jar, Veg } from "./ui";

/** The batch a buyer would get now, and one honest line about it. */
export function batchState(p: Product, lang: Lang, today: Day, stock: Record<string, Stock>) {
  const t = words[lang].card, batches = nextBatches(p, today, 3), b = batches[0], s = status(b, stock[b.id], today);
  const next = batches.find((x) => ["open", "few"].includes(status(x, stock[x.id], today)));
  const left = stock[b.id]?.left ?? b.jars;
  if (s === "waiting") return { s, b, when: fill(t.opens, { month: monthName(monthOf(b.cook), lang) }), note: t.join };
  const when = fill(t.cookedOnly, { cook: fmtDay(b.cook, lang) });
  if (s === "full") return { s, b, when, note: next ? fill(t.full, { cook: fmtDay(next.cook, lang) }) : t.join };
  return { s, b, when, note: s === "few" ? fill(t.few, { n: left }) : fill(t.left, { n: left, all: b.jars }) };
}

export function Tile({ p, lang, today, stock, big = false, eager = false }: { p: Product; lang: Lang; today: Day; stock: Record<string, Stock>; big?: boolean; eager?: boolean }) {
  const t = words[lang], state = batchState(p, lang, today, stock), drop = priceDrop(p, today);
  return (
    <article className={big ? "md:col-span-2 md:row-span-2" : ""}>
      <Link href={href(lang, `/p/${p.slug}`)} className={`group h-full ${big ? "flex flex-col" : "block"}`}>
        <div className={`tile ${big ? "grid flex-1 content-end" : ""}`} style={{ background: tint(p.slug) }}>
          <Jar slug={p.slug} eager={eager} sizes={big ? "(max-width: 48rem) 92vw, 620px" : "(max-width: 48rem) 46vw, 300px"} className={`mx-auto h-auto ${big ? "w-[94%]" : "w-full"}`} />
        </div>
        <div className="pt-3">
          <h3 className={`decoration-2 underline-offset-4 group-hover:underline ${big ? "md:text-[2.2rem]" : ""}`}>{p.name[lang]}</h3>
          <p className="mt-1 text-[0.95rem] leading-snug text-soft"><Veg label="Vegetarian" /> {p.line[lang]}</p>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-3 leading-snug">
            <strong className="text-[1.15rem] tabular-nums">{inr(priceOn(p, today))}</strong>
            {drop && <span className="text-[0.95rem] text-leaf">{fill(t.card.drop, { old: drop.lowestBefore })}</span>}
          </p>
          <p className="text-[0.95rem] leading-snug">{state.when}. <span className={state.s === "few" ? "font-semibold text-chilli" : "text-soft"}>{state.note}</span></p>
        </div>
      </Link>
    </article>
  );
}

export function Passport({ p, lang, cook }: { p: Product; lang: Lang; cook: Day }) {
  const t = words[lang].item, maker = makerBySlug.get(p.maker)!;
  const rows: [string, React.ReactNode][] = [
    [t.made, fmtDay(cook, lang, { day: "numeric", month: "long", year: "numeric" })],
    [t.place, `${p.place}. ${maker.name}`],
    [t.inside, p.ingredients.join(", ")],
    [t.contains, p.allergens.length ? <strong key="a">{p.allergens.join(", ")}</strong> : t.none],
    [t.heat, <span key="h">{fill(t.heatOf, { n: p.heat })}</span>],
    [t.keeps, fill(t.days, { n: p.shelfDays })],
    [t.licence, t.licenceNote],
  ];
  return (
    <div className="overflow-hidden rounded-[22px] bg-paper">
      <div className="relative bg-glaze px-6 pt-6 pb-5 text-cream">
        <p className="font-serif text-[2rem] leading-tight">{p.name[lang]}</p>
        <svg className="absolute top-[calc(100%-1px)] left-0 h-6 w-full text-glaze" viewBox="0 0 1200 56" preserveAspectRatio="none" aria-hidden="true"><path fill="currentColor" d="M0 0h1200v24c-96-10-150 14-236 26s-140 4-232-22-142-18-240 0-150 26-250 10S96 14 0 30z" /></svg>
      </div>
      <dl className="grid grid-cols-[8.5rem_1fr] gap-x-4 gap-y-2.5 px-6 pt-10 pb-7 leading-snug">
        {rows.map(([k, v]) => <div key={k} className="contents"><dt className="text-soft">{k}</dt><dd>{v}</dd></div>)}
      </dl>
    </div>
  );
}
