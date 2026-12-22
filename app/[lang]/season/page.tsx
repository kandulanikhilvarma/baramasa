import Link from "next/link";
import { Season } from "@/components/season";
import { FESTIVAL_SOURCE, nextFestivals } from "@/content/festivals";
import { fill, href, words } from "@/content/words";
import { daysBetween, fmtLong, todayIST } from "@/lib/dates";
import { meta, type LangParams } from "@/lib/site";

export const revalidate = 3600;
export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return meta(lang, "/season", words[lang].nav.season, words[lang].home.seasonSub);
}
export default async function SeasonPage({ params }: LangParams) {
  const { lang } = await params, t = words[lang], today = todayIST();
  return (
    <div className="wrap pt-[clamp(4.5rem,8vw,7rem)] pb-24">
      <h1 className="max-w-[16ch]">{t.home.season}</h1>
      <p className="mt-4 mb-10 max-w-[52ch] text-soft">{t.home.seasonSub}</p>
      <Season lang={lang} today={today} />
      <section className="mt-20">
        <h2>{t.gifts.by}</h2>
        <ul className="mt-6 max-w-3xl">
          {nextFestivals(today, 11).map((f) => (
            <li key={f.key} className="grid grid-cols-[1fr_auto] items-baseline gap-x-6 border-t border-line py-3.5 sm:grid-cols-[1.1fr_1.2fr_auto]">
              <span className="font-serif text-[1.45rem] leading-tight">{f.name[lang]}</span>
              <span className="text-soft max-sm:order-3 max-sm:col-span-2">{fmtLong(f.day, lang)}{f.moon && ` ${{ en: "(by the moon)", te: "(చంద్ర దర్శనం బట్టి)", hi: "(चाँद के हिसाब से)" }[lang]}`}</span>
              <Link href={href(lang, `/gifts?by=${f.key}`)} prefetch={false} className="link inline-flex min-h-11 items-center">{fill(t.home.days, { n: daysBetween(today, f.day) })}</Link>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[0.95rem] text-soft"><a className="link" href={FESTIVAL_SOURCE}>{t.item.source}</a></p>
      </section>
    </div>
  );
}
