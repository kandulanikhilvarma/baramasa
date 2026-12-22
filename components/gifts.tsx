"use client";

import Link from "next/link";
import { useState } from "react";
import { cardLangNames, cards, occasionNames, occasions, type CardLang, type Occasion } from "@/content/cards";
import { makerBySlug } from "@/content/makers";
import { tint } from "@/content/months";
import { bySlug } from "@/content/products";
import type { Lang } from "@/content/types";
import type { Words } from "@/content/words";
import { daysBetween, fmtDay, inr, type Day } from "@/lib/dates";
import { freshness } from "@/lib/freshness";
import { arrival, circle, validPin } from "@/lib/pincode";
import { setShop } from "@/lib/store";
import { Jar } from "./ui";

type Food = { slug: string; cook: Day; price: number };
type Row = { id: string; name: string; pin: string; lang: CardLang; text: string };
const put = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k]));
const blank = (id: string, lang: CardLang, o: Occasion): Row => ({ id, name: "", pin: "", lang, text: cards[lang][o] });

export function GiftBuilder({ lang, foods, festivals, by, rates, cartHref, t }: {
  lang: Lang; foods: Food[]; festivals: { key: string; name: string; day: Day }[]; by?: string; rates: { date: string; rates: Record<string, number> } | null; cartHref: string;
  t: { gifts: Words["gifts"]; stale: string; remove: string; pin: string; badPin: string; goCart: string };
}) {
  const [slug, setSlug] = useState(foods[0].slug), [occasion, setOccasion] = useState<Occasion>("festival");
  const [rows, setRows] = useState<Row[]>([blank("g1", lang, "festival")]);
  const [deadline, setDeadline] = useState(by ?? ""), [hide, setHide] = useState(true), [money, setMoney] = useState("USD"), [done, setDone] = useState(false), [tried, setTried] = useState(false);
  const food = foods.find((f) => f.slug === slug)!, p = bySlug.get(slug)!, zone = makerBySlug.get(p.maker)!.zone, festival = festivals.find((f) => f.key === deadline);
  const edit = (id: string, change: Partial<Row>) => { setDone(false); setRows((r) => r.map((x) => (x.id === id ? { ...x, ...change } : x))); };
  const check = (r: Row) => {
    if (!validPin(r.pin)) return null;
    const arrive = arrival(food.cook, zone, r.pin), f = freshness(food.cook, arrive, p.shelfDays);
    if (!f.ok) return { ok: false, text: put(t.stale, { all: p.shelfDays, left: Math.max(0, f.daysLeft), place: circle(r.pin)! }) };
    if (!festival) return { ok: true, text: put(t.gifts.anytime, { arrive: fmtDay(arrive, lang) }) };
    const early = daysBetween(arrive, festival.day);
    return early >= 0 ? { ok: true, text: put(t.gifts.inTime, { arrive: fmtDay(arrive, lang), n: early, festival: festival.name }) } : { ok: false, text: put(t.gifts.late, { arrive: fmtDay(arrive, lang), festival: festival.name }) };
  };
  const ready = rows.every((r) => r.name.trim().length > 1 && check(r)?.ok), total = rows.length * food.price;

  return (
    <div className="grid gap-12">
      <fieldset>
        <legend className="mb-4 font-serif text-[2rem]">{t.gifts.food}</legend>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
          {foods.map((f) => (
            <label key={f.slug} className="cursor-pointer rounded-[20px] p-1.5 text-center leading-tight has-checked:bg-leaf has-checked:text-white has-focus-visible:outline-3">
              <input type="radio" name="food" className="sr-only" checked={f.slug === slug} onChange={() => { setSlug(f.slug); setDone(false); }} />
              <span className="tile rounded-2xl" style={{ background: tint(f.slug) }}><Jar slug={f.slug} sizes="150px" className="h-auto w-full" /></span>
              <span className="block pt-2 text-[0.95rem]">{bySlug.get(f.slug)!.name[lang]}</span><span className="block pb-1 text-[0.95rem] font-semibold tabular-nums">{inr(f.price)}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2 md:max-w-3xl">
        <div><label className="label" htmlFor="by">{t.gifts.by}</label><select id="by" className="field" value={deadline} onChange={(e) => { setDeadline(e.target.value); setDone(false); }}><option value="">{t.gifts.noDate}</option>{festivals.map((f) => <option key={f.key} value={f.key}>{f.name}, {fmtDay(f.day, lang)}</option>)}</select></div>
        <div><label className="label" htmlFor="occasion">{t.gifts.occasion}</label><select id="occasion" className="field" value={occasion} onChange={(e) => { const o = e.target.value as Occasion; setRows((r) => r.map((x) => (x.text === cards[x.lang][occasion] ? { ...x, text: cards[x.lang][o] } : x))); setOccasion(o); }}>{occasions.map((o) => <option key={o} value={o}>{occasionNames[lang][o]}</option>)}</select></div>
      </div>

      <section>
        <h2 className="mb-4 text-[2rem]">{t.gifts.people}</h2>
        <ul className="grid gap-5">
          {rows.map((r) => {
            const c = check(r), noName = tried && r.name.trim().length < 2, noPin = tried && !validPin(r.pin);
            return (
              <li key={r.id} className="grid gap-x-6 gap-y-4 rounded-[24px] bg-paper p-5 md:grid-cols-[1fr_1.3fr]">
                <div className="grid content-start gap-4">
                  <div><label className="label" htmlFor={`${r.id}n`}>{t.gifts.person}</label><input id={`${r.id}n`} className="field" value={r.name} maxLength={60} autoComplete="off" aria-invalid={noName} onChange={(e) => edit(r.id, { name: e.target.value })} /></div>
                  <div><label className="label" htmlFor={`${r.id}p`}>{t.pin}</label><input id={`${r.id}p`} className="field max-w-40 tabular-nums" value={r.pin} inputMode="numeric" maxLength={6} autoComplete="off" aria-invalid={noPin} onChange={(e) => edit(r.id, { pin: e.target.value.trim() })} />{noPin && <p className="mt-1 font-semibold text-chilli">{t.badPin}</p>}</div>
                  <p role="status" className={`leading-snug ${c && !c.ok ? "font-semibold text-chilli" : "text-leaf"}`}>{c?.text}</p>
                </div>
                <div>
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div><label className="label" htmlFor={`${r.id}l`}>{t.gifts.cardLang}</label><select id={`${r.id}l`} className="field min-w-40 font-[system-ui]" value={r.lang} onChange={(e) => { const l = e.target.value as CardLang; edit(r.id, { lang: l, ...(r.text === cards[r.lang][occasion] && { text: cards[l][occasion] }) }); }}>{Object.entries(cardLangNames).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></div>
                    {rows.length > 1 && <button type="button" className="link min-h-11" onClick={() => setRows((x) => x.filter((y) => y.id !== r.id))}>{t.remove}</button>}
                  </div>
                  <label className="label mt-4" htmlFor={`${r.id}t`}>{t.gifts.words}</label>
                  <textarea id={`${r.id}t`} lang={r.lang} rows={3} maxLength={240} className="field bg-[#fff6d6] font-[system-ui] text-[1.15rem] leading-relaxed" value={r.text} onChange={(e) => edit(r.id, { text: e.target.value })} />
                </div>
              </li>
            );
          })}
        </ul>
        <button type="button" className="btn btn-line mt-5" disabled={rows.length >= 9} onClick={() => setRows((r) => [...r, blank(`g${Math.max(...r.map((x) => Number(x.id.slice(1)))) + 1}`, r.at(-1)!.lang, occasion)])}>{t.gifts.addPerson}</button>
      </section>

      <div className="rounded-[28px] bg-mint p-6 md:p-8">
        <p className="text-[1.3rem] font-semibold">{put(t.gifts.addAll, { n: rows.length, total: total.toLocaleString("en-IN") })}</p>
        <label className="my-3 flex min-h-11 items-center gap-3"><input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} className="h-5 w-5 accent-leaf" />{t.gifts.hide}</label>
        <button type="button" className="btn btn-dark" onClick={() => {
          setTried(true);
          if (!ready) return;
          const stamp = Date.now().toString(36);
          setShop((s) => ({ ...s, people: [...s.people, ...rows.map((r) => ({ id: `${stamp}${r.id}`, name: r.name.trim(), pin: r.pin, gift: { lang: r.lang, text: r.text.trim(), hide, ...(deadline && { by: deadline }) }, items: [{ kind: "jar" as const, slug, day: food.cook, qty: 1 }] }))].slice(0, 10) }));
          setDone(true);
          setTried(false);
          setRows([blank("g1", rows[0].lang, occasion)]);
        }}>{t.gifts.add}</button>
        <p role="status" className="mt-2 min-h-11">{done && <Link className="link inline-flex min-h-11 items-center font-semibold" href={cartHref}>{t.goCart}</Link>}</p>
        {rates && (
          <div className="mt-4 border-t border-leaf/25 pt-5">
            <label className="label" htmlFor="money">{t.gifts.abroad}</label>
            <div className="flex flex-wrap items-center gap-4">
              <select id="money" className="field w-auto min-w-28" value={money} onChange={(e) => setMoney(e.target.value)}>{Object.keys(rates.rates).sort().map((c) => <option key={c}>{c}</option>)}</select>
              <strong className="text-[1.2rem]">{put(t.gifts.about, { amount: new Intl.NumberFormat("en-IN", { style: "currency", currency: money }).format(total * rates.rates[money]) })}</strong>
            </div>
            <p className="mt-2 text-[0.95rem]">{t.gifts.abroadSub} {put(t.gifts.rate, { day: fmtDay(rates.date, lang) })}.</p>
          </div>
        )}
      </div>
    </div>
  );
}
