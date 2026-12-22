"use client";

import Link from "next/link";
import { useState } from "react";
import type { Batch, Status } from "@/lib/batches";
import { fmtDay } from "@/lib/dates";
import { freshness } from "@/lib/freshness";
import { arrival, circle } from "@/lib/pincode";
import { addItem, useShop } from "@/lib/store";
import type { Lang } from "@/content/types";
import { PinForm, type PinWords } from "./client";

export type BuyBatch = Batch & { state: Status; left: number };
type T = { choose: string; qty: string; less: string; more: string; add: string; added: string; goCart: string; needPin: string; fresh: string; stale: string; cooked: string; cookedOnly: string; left: string; few: string; full: string };
const put = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k]));

export function Stepper({ n, set, max, t }: { n: number; set: (n: number) => void; max: number; t: Pick<T, "less" | "more" | "qty"> }) {
  return (
    <div role="group" aria-label={t.qty} className="inline-flex items-center rounded-full shadow-[inset_0_0_0_1.5px_#8c7b74]">
      <button type="button" aria-label={t.less} onClick={() => set(n - 1)} className="grid h-12 w-12 place-items-center rounded-full text-2xl hover:bg-ash">−</button>
      <output className="min-w-7 text-center font-semibold tabular-nums">{n}</output>
      <button type="button" aria-label={t.more} disabled={n >= max} onClick={() => set(n + 1)} className="grid h-12 w-12 place-items-center rounded-full text-2xl hover:bg-ash disabled:opacity-40">+</button>
    </div>
  );
}

export function Buy({ slug, lang, zone, shelfDays, batches, cartHref, t, pin: pinWords }: { slug: string; lang: Lang; zone: string; shelfDays: number; batches: BuyBatch[]; cartHref: string; t: T; pin: PinWords }) {
  const { pin } = useShop();
  const open = batches.filter((b) => b.state === "open" || b.state === "few");
  const [picked, setPicked] = useState(open[0]?.id);
  const [n, setN] = useState(1);
  const [added, setAdded] = useState(false);
  const batch = batches.find((b) => b.id === picked);
  const arrive = pin && batch ? arrival(batch.cook, zone, pin) : null;
  const fresh = arrive && batch ? freshness(batch.cook, arrive, shelfDays) : null;
  return (
    <div>
      <fieldset>
        <legend className="label">{t.choose}</legend>
        <div className="grid gap-2">
          {batches.map((b) => {
            const off = b.state === "full" || b.state === "waiting";
            return (
              <label key={b.id} className={`flex min-h-14 items-center gap-3 rounded-2xl px-4 py-2 leading-snug shadow-[inset_0_0_0_1.5px_var(--color-line)] has-checked:bg-paper has-checked:shadow-[inset_0_0_0_2.5px_var(--color-leaf)] ${off ? "text-soft" : "cursor-pointer"}`}>
                <input type="radio" name="batch" value={b.id} disabled={off} checked={b.id === picked} onChange={() => { setPicked(b.id); setN(1); setAdded(false); }} className="h-5 w-5 accent-leaf" />
                <span className="flex-1">{pin ? put(t.cooked, { cook: fmtDay(b.cook, lang), arrive: fmtDay(arrival(b.cook, zone, pin), lang) }) : put(t.cookedOnly, { cook: fmtDay(b.cook, lang) })}</span>
                <span className={`text-[0.95rem] ${b.state === "few" ? "font-semibold text-chilli" : "text-soft"}`}>{off ? t.full : b.state === "few" ? put(t.few, { n: b.left }) : put(t.left, { n: b.left, all: b.jars })}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {!pin && <div className="mt-5 rounded-2xl bg-ash p-5"><p className="mb-3 font-semibold">{t.needPin}</p><PinForm t={pinWords} /></div>}
      {fresh && (
        <div className="mt-5" role="status">
          <p className={fresh.ok ? "" : "font-semibold text-chilli"}>{put(fresh.ok ? t.fresh : t.stale, { left: Math.max(0, fresh.daysLeft), all: shelfDays, place: circle(pin!) ?? pin! })}</p>
          {fresh.ok && <div className="mt-2 h-3 overflow-hidden rounded-full bg-ash" aria-hidden="true"><div className="h-full rounded-full bg-leaf" style={{ width: `${Math.round(fresh.share * 100)}%` }} /></div>}
        </div>
      )}

      {batch && (!fresh || fresh.ok) && (
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Stepper n={n} max={Math.min(20, batch.left)} set={(x) => setN(Math.max(1, x))} t={t} />
          <button type="button" className="btn flex-1 whitespace-nowrap" onClick={() => { addItem({ kind: "jar", slug, day: batch.cook, qty: n }); setAdded(true); }}>{t.add}</button>
        </div>
      )}
      <p role="status" className="mt-3 min-h-11">{added && <><strong>{t.added}.</strong> <Link href={cartHref} className="link inline-flex min-h-11 items-center">{t.goCart}</Link></>}</p>
    </div>
  );
}
