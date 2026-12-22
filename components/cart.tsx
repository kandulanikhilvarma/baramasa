"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { place } from "@/app/shop-actions";
import { tint } from "@/content/months";
import { bySlug } from "@/content/products";
import type { Lang } from "@/content/types";
import type { Words } from "@/content/words";
import { fmtDay, inr, type Day } from "@/lib/dates";
import { circle, validPin } from "@/lib/pincode";
import { quote, type Line } from "@/lib/quote";
import { emptyCart, setQty, setShop, useShop, type Person } from "@/lib/store";
import { Stepper } from "./buy";
import { Jar } from "./ui";

type T = { cart: Words["cart"]; card: Words["card"]; item: Pick<Words["item"], "qty" | "less" | "more">; modes: Words["modes"]; plan: string; seat: string };
const put = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k]));

function Row({ line, person, lang, t }: { line: Line; person: Person; lang: Lang; t: T }) {
  const { item } = line, p = item.kind === "jar" ? bySlug.get(item.slug) : null;
  const title = p ? p.name[lang] : item.kind === "plan" ? `${t.plan}, ${item.months}` : line.title;
  const when = item.kind === "plan" ? (item.mode === "any" ? "" : t.modes[item.mode]) : item.kind === "seat" ? fmtDay(item.day, lang) : line.arrive ? put(t.card.cooked, { cook: fmtDay(item.day, lang), arrive: fmtDay(line.arrive, lang) }) : put(t.card.cookedOnly, { cook: fmtDay(item.day, lang) });
  return (
    <li className="grid grid-cols-[5rem_1fr_auto] items-start gap-x-4 gap-y-2 border-t border-line py-4">
      <span className="tile rounded-2xl" style={{ background: p ? tint(p.slug) : "#F4B70A" }}><Jar slug={p?.slug ?? (item.kind === "seat" ? "filter-coffee" : "nolen-gur")} sizes="80px" className="h-auto w-full" /></span>
      <div className="leading-snug">
        <p className="font-serif text-[1.35rem] leading-tight">{title}</p>
        <p className="text-[0.95rem] text-soft">{when}</p>
        {line.problem && <p className="mt-1 font-semibold text-chilli" role="alert">{line.problem === "stale" ? put(t.cart.staleLine, { place: circle(person.pin ?? "") ?? person.pin ?? "" }) : t.cart.full}</p>}
      </div>
      <p className="font-semibold tabular-nums">{inr(line.price * item.qty)}</p>
      <div className="col-start-2 col-end-4 flex flex-wrap items-center gap-3">
        {item.kind !== "plan" && <Stepper n={item.qty} max={20} set={(n) => setQty(person.id, line.key, n)} t={t.item} />}
        <button type="button" className="link min-h-11" onClick={() => setQty(person.id, line.key, 0)} aria-label={`${t.cart.remove}: ${title}`}>{t.cart.remove}</button>
      </div>
    </li>
  );
}

export function Cart({ lang, today, home, orderBase, t }: { lang: Lang; today: Day; home: string; orderBase: string; t: T }) {
  const shop = useShop(), router = useRouter();
  const people = shop.people.filter((p) => p.items.length), q = quote(people, today);
  const [bad, setBad] = useState<Record<string, string>>({});
  const [failed, setFailed] = useState("");
  const [busy, start] = useTransition();

  if (!people.length)
    return <div className="max-w-md"><h1>{t.cart.empty}</h1><p className="mt-3 mb-7 text-soft">{t.cart.emptySub}</p><Link href={home} className="btn btn-dark">{t.cart.browse}</Link></div>;

  const submit = (form: HTMLFormElement) => {
    const f = new FormData(form), get = (p: Person, k: string) => String(f.get(`${p.id}.${k}`) ?? "").trim(), errors: Record<string, string> = {};
    const parcels = people.map((p) => {
      const phone = get(p, "phone").replace(/[\s-]/g, "").replace(/^(\+?91|0)(?=\d{10}$)/, "");
      if (get(p, "name").length < 2) errors[`${p.id}.name`] = t.cart.badName;
      if (!/^[6-9]\d{9}$/.test(phone)) errors[`${p.id}.phone`] = t.cart.badPhone;
      if (get(p, "address").length < 8) errors[`${p.id}.address`] = t.cart.badAddress;
      if (!validPin(p.pin ?? "")) errors[`${p.id}.pin`] = t.cart.pin;
      return { name: get(p, "name"), phone, address: get(p, "address"), pin: p.pin ?? "", ...(p.gift && { gift: p.gift }), items: p.items };
    });
    setBad(errors);
    const first = Object.keys(errors)[0];
    if (first) return (form.elements.namedItem(first) as HTMLElement | null)?.focus();
    setFailed("");
    start(async () => {
      const r = await place({ lang, parcels }).catch(() => ({ ok: false as const, why: "failed" as const }));
      if (r.ok) {
        router.push(`${orderBase}/${r.id}/${r.key}`);
        emptyCart();
      } else setFailed({ check: t.cart.error, full: t.cart.full, many: t.cart.many, failed: t.cart.failed }[r.why]);
    });
  };
  const field = (p: Person, k: "name" | "phone" | "address", props: React.InputHTMLAttributes<HTMLInputElement>) => {
    const id = `${p.id}.${k}`;
    return (
      <div className={k === "address" ? "sm:col-span-2" : ""}>
        <label className="label" htmlFor={id}>{t.cart[k]}</label>
        <input id={id} name={id} className="field" aria-invalid={Boolean(bad[id])} aria-describedby={bad[id] ? `${id}-e` : undefined} {...props} />
        {bad[id] && <p id={`${id}-e`} className="mt-1 font-semibold text-chilli">{bad[id]}</p>}
      </div>
    );
  };

  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); submit(e.currentTarget); }} className="grid items-start gap-x-14 gap-y-10 lg:grid-cols-[1.5fr_1fr]">
      <div>
        <h1>{t.cart.title}</h1>
        {people.map((p, i) => (
          <section key={p.id} className="mt-9" aria-label={p.id === "me" ? t.cart.me : put(t.cart.for, { name: p.name })}>
            <h2 className="text-[1.9rem]">{p.id === "me" ? t.cart.me : put(t.cart.for, { name: p.name })}</h2>
            {p.gift && <p className="mt-2 rounded-2xl bg-mint px-4 py-3 leading-snug"><span lang={p.gift.lang} className="font-[system-ui]">{p.gift.text}</span>{p.gift.hide && <span className="text-soft"> {t.cart.hidden}.</span>}</p>}
            <ul className="mt-3">{q.parcels[i].lines.map((l) => <Row key={l.key} line={l} person={p} lang={lang} t={t} />)}</ul>
            <fieldset className="grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
              <legend className="sr-only">{t.cart.details}</legend>
              {field(p, "name", { autoComplete: p.id === "me" ? "name" : "off", maxLength: 60, defaultValue: p.name })}
              {field(p, "phone", { autoComplete: p.id === "me" ? "tel-national" : "off", inputMode: "tel", maxLength: 16 })}
              {field(p, "address", { autoComplete: p.id === "me" ? "street-address" : "off", maxLength: 200 })}
              <div>
                <label className="label" htmlFor={`${p.id}.pin`}>{t.cart.pin}</label>
                <input id={`${p.id}.pin`} name={`${p.id}.pin`} className="field max-w-40 tabular-nums" inputMode="numeric" maxLength={6} autoComplete="postal-code" defaultValue={p.pin} aria-invalid={Boolean(bad[`${p.id}.pin`])}
                  onChange={(e) => { const pin = e.target.value.trim(); if (validPin(pin)) { setBad((b) => ({ ...b, [`${p.id}.pin`]: "" })); setShop((s) => ({ ...s, ...(p.id === "me" && { pin }), people: s.people.map((x) => (x.id === p.id ? { ...x, pin } : x)) })); } }} />
                <p className="mt-1 text-[0.95rem] text-soft">{circle(p.pin ?? "")}</p>
              </div>
            </fieldset>
          </section>
        ))}
      </div>
      <aside className="rounded-[24px] bg-paper p-6 lg:sticky lg:top-6">
        <dl className="grid grid-cols-[1fr_auto] gap-y-2 tabular-nums">
          <dt>{t.cart.items}</dt><dd className="text-right">{inr(q.items)}</dd>
          <dt>{t.cart.delivery}</dt><dd className="text-right">{q.delivery ? inr(q.delivery) : t.cart.free}</dd>
          <dt className="border-t border-line pt-3 text-[1.25rem] font-semibold">{t.cart.total}</dt><dd className="border-t border-line pt-3 text-right text-[1.25rem] font-semibold">{inr(q.total)}</dd>
        </dl>
        <p className="mt-2 text-[0.95rem] text-soft">{t.cart.freeOver}</p>
        <p className="mt-5 rounded-2xl bg-haldi px-4 py-3 leading-snug">{t.cart.fake}</p>
        <button className="btn btn-dark mt-5 w-full" disabled={busy || !q.ok}>{busy ? t.cart.placing : `${t.cart.place}, ${inr(q.total)}`}</button>
        <p role="alert" className="mt-3 font-semibold text-chilli">{failed}</p>
        <p className="text-[0.95rem] text-soft">{t.cart.hold}</p>
      </aside>
    </form>
  );
}
