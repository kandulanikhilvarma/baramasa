import Link from "next/link";
import { AddButton } from "@/components/add";
import { Jar } from "@/components/ui";
import { makerBySlug } from "@/content/makers";
import { tint } from "@/content/months";
import { tastings } from "@/content/tastings";
import { href, words } from "@/content/words";
import { fmtLong, inr, todayIST } from "@/lib/dates";
import { stock as readStock } from "@/lib/server/db";
import { meta, type LangParams } from "@/lib/site";
import { tastingDays } from "@/lib/tasting";

export const revalidate = 300;
export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return meta(lang, "/tastings", words[lang].footer.tastings, "Small tables where you taste, cut and cook with the maker.");
}
export default async function Tastings({ params }: LangParams) {
  const { lang } = await params, t = words[lang], today = todayIST(), stock = await readStock();
  return (
    <div className="wrap pt-[clamp(4.5rem,8vw,7rem)] pb-24">
      <h1>A table with the maker</h1>
      <p className="mt-4 max-w-[52ch] text-soft">Small groups, one skill, something to take home. These are sample events: booking works, but nobody is waiting at the door.</p>
      <ul className="mt-12 grid gap-14">
        {tastings.map((e) => (
          <li key={e.slug} className="grid items-start gap-x-12 gap-y-6 md:grid-cols-[1fr_1.5fr]">
            <div className="tile" style={{ background: tint(e.taste[0]) }}><Jar slug={e.taste[0]} sizes="(max-width: 48rem) 90vw, 420px" className="h-auto w-full" /></div>
            <div>
              <h2>{e.title}</h2>
              <p className="mt-2 text-soft">{e.town}, {e.hours}. With <Link className="link" href={href(lang, `/makers/${e.host}`)}>{makerBySlug.get(e.host)!.name}</Link>.</p>
              <p className="mt-4 max-w-[56ch]">{e.what}</p>
              <ul className="mt-5">
                {tastingDays(e, today).map((d) => {
                  const s = stock[`tasting-${e.slug}:${d}`], left = s?.closed ? 0 : (s?.left ?? e.seats);
                  return (
                    <li key={d} className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line py-3">
                      <span className="min-w-48 flex-1">{fmtLong(d, lang)}</span><span className="text-soft">{left} of {e.seats} seats</span><strong className="tabular-nums">{inr(e.price)}</strong>
                      {left > 0 && <AddButton item={{ kind: "seat", slug: e.slug, day: d, qty: 1 }} label="Book a seat" done={t.item.added} go={t.item.goCart} cartHref={href(lang, "/cart")} />}
                    </li>
                  );
                })}
              </ul>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
