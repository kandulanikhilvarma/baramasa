import Link from "next/link";
import { AddButton } from "@/components/add";
import { Jar } from "@/components/ui";
import { tint } from "@/content/months";
import { modes } from "@/content/types";
import { href, words } from "@/content/words";
import { fmtDay, inr, monthName, monthOf, todayIST } from "@/lib/dates";
import { PLAN_DELIVERY, planJars, planLengths } from "@/lib/plan";
import { meta, type LangParams } from "@/lib/site";

export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return meta(lang, "/plans", words[lang].footer.plans, "One jar a month, always something cooked that month. Skip any month.");
}
export default async function Plans({ params, searchParams }: LangParams & { searchParams: Promise<{ diet?: string; months?: string }> }) {
  const { lang } = await params, sp = await searchParams, t = words[lang];
  const mode = modes.find((m) => m === sp.diet) ?? "any", months = planLengths.find((n) => String(n) === sp.months) ?? 3, jars = planJars(mode, months, todayIST());
  const link = (d: string, n: number) => href(lang, `/plans?diet=${d}&months=${n}`), total = jars.reduce((s, j) => s + j.price, 0);
  return (
    <div className="wrap pt-[clamp(4.5rem,8vw,7rem)] pb-24">
      <h1 className="max-w-[16ch]">One jar a month, from that month</h1>
      <p className="mt-4 max-w-[54ch] text-soft">Pay once for 3, 6 or 12 months. No auto-debit and nothing to cancel. Skip a month from your order page.</p>
      <nav aria-label="Length" className="mt-8 flex flex-wrap gap-2">{planLengths.map((n) => <Link key={n} scroll={false} href={link(mode, n)} aria-current={n === months ? "true" : undefined} className="chip">{n} months</Link>)}</nav>
      <nav aria-label={t.shop.diet} className="mt-2 flex flex-wrap gap-2">
        <Link scroll={false} href={link("any", months)} aria-current={mode === "any" ? "true" : undefined} className="chip">Anything</Link>
        {modes.map((m) => <Link key={m} scroll={false} href={link(m, months)} aria-current={m === mode ? "true" : undefined} className="chip">{t.modes[m]}</Link>)}
      </nav>
      {jars.length === months ? (
        <>
          <ol className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
            {jars.map((j) => <li key={j.batch.id} className="leading-snug"><span className="tile" style={{ background: tint(j.product.slug) }}><Jar slug={j.product.slug} sizes="200px" className="h-auto w-full" /></span><span className="mt-2 block text-soft">{monthName(monthOf(j.batch.cook), lang)}</span><Link href={href(lang, `/p/${j.product.slug}`)} className="font-serif text-[1.3rem] hover:underline">{j.product.name[lang]}</Link><span className="block text-[0.95rem] text-soft">{t.card.cookedOnly.replace("{cook}", fmtDay(j.batch.cook, lang))}</span></li>)}
          </ol>
          <div className="mt-10 rounded-[28px] bg-mint p-6 md:p-8">
            <p className="mb-4 text-[1.3rem]"><strong className="tabular-nums">{inr(total)}</strong> for {months} jars, with ₹{PLAN_DELIVERY} delivery a month already in it.</p>
            <AddButton item={{ kind: "plan", mode, months, qty: 1 }} label={t.item.add} done={t.item.added} go={t.item.goCart} cartHref={href(lang, "/cart")} />
          </div>
        </>
      ) : <p className="mt-10 rounded-[24px] bg-haldi px-6 py-5">There are not enough foods of this kind for {months} months. Try a shorter plan, or another diet.</p>}
    </div>
  );
}
