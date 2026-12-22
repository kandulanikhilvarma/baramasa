import Link from "next/link";
import type { Lang } from "@/content/types";
import { href, langNames, words } from "@/content/words";
import { site } from "@/lib/site";
import { CartCount, LangLinks, PinButton } from "./client";
import { Drip } from "./ui";

export function Header({ lang }: { lang: Lang }) {
  const t = words[lang], links = [["/season", t.nav.season], ["/shop", t.nav.shop], ["/map", t.nav.map], ["/gifts", t.nav.gifts], ["/ask", t.nav.ask]] as const;
  return (
    <header className="on-dark relative z-20 bg-glaze text-cream">
      <p className="bg-ink px-4 py-1.5 text-center text-[0.9rem] leading-snug text-cream">{t.preview}</p>
      <div className="wrap flex flex-wrap items-center gap-x-3 gap-y-1 pt-3 sm:gap-x-5 pb-1 lg:flex-nowrap">
        <Link href={href(lang, "/")} className="mr-auto font-serif text-[1.75rem] leading-none tracking-[-0.03em] sm:text-[2.1rem]" lang="en">Baramasa</Link>
        <nav aria-label={t.nav.main} className="order-last -mx-5 w-[calc(100%+2.5rem)] overflow-x-auto px-5 [scrollbar-width:none] lg:order-none lg:mx-0 lg:w-auto lg:px-0">
          <ul className="flex gap-6">
            {links.map(([path, label]) => <li key={path}><Link href={href(lang, path)} className="inline-flex min-h-11 items-center whitespace-nowrap decoration-haldi decoration-2 underline-offset-8 hover:underline">{label}</Link></li>)}
          </ul>
        </nav>
        <div className="hidden sm:block"><LangLinks lang={lang} names={langNames} label={t.nav.lang} /></div>
        <PinButton t={t.pin} />
        <Link href={href(lang, "/cart")} className="btn px-4">{t.nav.cart}<CartCount /></Link>
      </div>
      <Drip className="text-glaze" />
    </header>
  );
}

export function Footer({ lang }: { lang: Lang }) {
  const t = words[lang].footer;
  const links = [["/how", t.how], ["/makers", t.makers], ["/shelves", t.shelves], ["/tastings", t.tastings], ["/plans", t.plans], ["/you", words[lang].nav.you], ["/desk", t.desk], ["/help", t.help], ["/terms", t.terms], ["/privacy", t.privacy], ["/licences", t.licences], ["/credits", t.credits]] as const;
  return (
    <footer className="on-dark bg-glaze text-[#EBD9CC]">
      <div className="wrap grid gap-10 pt-16 pb-10 md:grid-cols-[1.1fr_1.4fr]">
        <div>
          <p className="font-serif text-5xl tracking-[-0.03em] text-cream" lang="en">Baramasa</p>
          <p className="mt-3 max-w-[26ch]">{t.line}</p>
          <div className="mt-5 -ml-2"><LangLinks lang={lang} names={langNames} label={words[lang].nav.lang} /></div>
        </div>
        <ul className="grid grid-cols-2 gap-x-6 sm:grid-cols-3">
          {links.map(([path, label]) => <li key={path}><Link href={href(lang, path)} prefetch={false} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">{label}</Link></li>)}
        </ul>
      </div>
      <div className="wrap flex flex-wrap gap-x-8 pb-8">
        <a href={site.studio} className="link inline-flex min-h-11 items-center">{t.built}</a>
        <a href={site.repo} className="link inline-flex min-h-11 items-center">{t.code}</a>
      </div>
    </footer>
  );
}
