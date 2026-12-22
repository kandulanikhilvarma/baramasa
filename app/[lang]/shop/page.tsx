import Link from "next/link";
import { Tile } from "@/components/tile";
import { nextEkadashi } from "@/content/festivals";
import { kinds, modes, type Kind, type Mode } from "@/content/types";
import { fill, href, words } from "@/content/words";
import { fmtLong, monthOf, todayIST } from "@/lib/dates";
import { rank } from "@/lib/search";
import { stock as readStock } from "@/lib/server/db";
import { meta, type LangParams } from "@/lib/site";
import { understand } from "@/lib/understand";

type Props = LangParams & { searchParams: Promise<Record<string, string | string[] | undefined>> };
export async function generateMetadata({ params, searchParams }: Props) {
  const { lang } = await params;
  const filtered = Object.keys(await searchParams).length > 0;
  return { ...meta(lang, "/shop", words[lang].shop.title, words[lang].home.batchesSub), ...(filtered && { robots: { index: false } }) };
}

export default async function Shop({ params, searchParams }: Props) {
  const { lang } = await params, sp = await searchParams, t = words[lang], today = todayIST(), stock = await readStock();
  const one = (k: string) => { const v = sp[k]; return (Array.isArray(v) ? v[0] : v)?.trim() || undefined; };
  const q = one("q")?.slice(0, 300), skip = new Set((one("skip") ?? "").split(",").filter(Boolean));
  const diet = modes.find((m) => m === one("diet")), kind = kinds.find((k) => k === one("kind")), season = one("now") === "1";

  const wish = understand(q ?? "", today);
  wish.modes = [...new Set([...wish.modes.filter((m) => !skip.has(m)), ...(diet ? [diet] : [])])];
  wish.avoid = wish.avoid.filter((a) => !skip.has(a));
  if (skip.has("max")) wish.max = undefined;
  if (skip.has("heat")) wish.maxHeat = wish.minHeat = undefined;
  if (skip.has("month")) wish.month = undefined;
  if (season) wish.month = monthOf(today);
  if (kind) wish.kind = kind;

  const { hits: ranked, loose } = q ? rank(wish, today) : { hits: rank({ ...wish, terms: [] }, today).hits, loose: false };
  const hits = kind ? ranked.filter((p) => p.kind === kind) : ranked;

  const link = (change: Record<string, string | undefined>) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries({ q, diet, kind, now: season ? "1" : undefined, skip: [...skip].join(",") || undefined, ...change })) if (v) next.set(k, v);
    return href(lang, `/shop${next.size ? `?${next}` : ""}`);
  };
  const drop = (key: string) => link({ skip: [...skip, key].join(",") });
  const read: [string, string][] = [
    ...wish.modes.filter((m) => m !== diet).map((m): [string, string] => [t.modes[m as Mode], drop(m)]),
    ...wish.avoid.map((a): [string, string] => [fill(t.shop.without, { what: a.toLowerCase() }), drop(a)]),
    ...(wish.max ? [[fill(t.shop.under, { n: wish.max.toLocaleString("en-IN") }), drop("max")] as [string, string]] : []),
    ...(wish.maxHeat !== undefined ? [[t.shop.mild, drop("heat")] as [string, string]] : []),
    ...(wish.minHeat !== undefined ? [[t.shop.hot, drop("heat")] as [string, string]] : []),
  ];

  return (
    <div className="wrap pt-[clamp(4.5rem,8vw,7rem)] pb-24">
      <h1>{q ? `“${q}”` : t.shop.title}</h1>
      <p className="mt-3 text-soft">{t.shop.sub}</p>
      <form action={href(lang, "/shop")} role="search" className="mt-6 flex max-w-xl gap-2">
        <input name="q" defaultValue={q} maxLength={300} aria-label={t.hero.ask} placeholder={t.hero.ask} className="field" enterKeyHint="search" />
        <button className="btn btn-dark shrink-0 whitespace-nowrap">{t.hero.find}</button>
      </form>

      {read.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="text-soft">{t.shop.read}</span>
          {read.map(([label, to]) => <Link key={label} href={to} className="chip bg-mint" aria-label={`${t.shop.remove}: ${label}`}>{label}<span aria-hidden="true" className="ml-2 text-xl leading-none">×</span></Link>)}
        </div>
      )}

      <nav aria-label={t.shop.type} className="mt-7 flex flex-wrap gap-2">
        <Link scroll={false} href={link({ now: season ? undefined : "1" })} aria-current={season ? "true" : undefined} className="chip">{t.shop.now}</Link>
        {kinds.map((k: Kind) => <Link scroll={false} key={k} href={link({ kind: k === kind ? undefined : k })} aria-current={k === kind ? "true" : undefined} className="chip">{t.kinds[k]}</Link>)}
      </nav>
      <nav aria-label={t.shop.diet} className="mt-2 flex flex-wrap gap-2">
        {modes.map((m) => <Link scroll={false} key={m} href={link({ diet: m === diet ? undefined : m })} aria-current={m === diet ? "true" : undefined} className="chip">{t.modes[m]}</Link>)}
      </nav>

      {wish.modes.includes("vrat") && nextEkadashi(today) && <p className="mt-6 rounded-2xl bg-mint px-5 py-4">{fill(t.shop.ekadashi, { day: fmtLong(nextEkadashi(today)!, lang) })}</p>}
      {loose && hits.length > 0 && <p className="mt-6 rounded-2xl bg-haldi px-5 py-4">{t.shop.loose}</p>}

      <p className="mt-8 mb-6 text-soft" role="status">{hits.length === 1 ? t.shop.one : fill(t.shop.found, { n: hits.length })}. {t.shop.order}</p>
      {hits.length ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-5">
          {hits.map((p, i) => <Tile key={p.slug} p={p} lang={lang} today={today} stock={stock} eager={i < 2} />)}
        </div>
      ) : (
        <div className="max-w-xl">
          <h2>{t.shop.none}</h2>
          <p className="mt-3">{t.shop.noneSub}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={href(lang, "/shop")} className="btn btn-dark">{t.shop.clear}</Link>
            <Link href={href(lang, `/ask${q ? `?q=${encodeURIComponent(q)}` : ""}`)} className="btn btn-line">{t.nav.ask}</Link>
          </div>
        </div>
      )}
    </div>
  );
}
