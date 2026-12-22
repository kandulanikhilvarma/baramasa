import { notFound } from "next/navigation";
import { Passport } from "@/components/tile";
import { Jar } from "@/components/ui";
import { tint } from "@/content/months";
import { bySlug } from "@/content/products";
import type { Lang } from "@/content/types";
import { openGift } from "@/lib/server/orders";

export const metadata = { title: "Something was cooked for you", robots: { index: false }, referrer: "no-referrer" as const };

export default async function GiftPage({ params }: { params: Promise<{ lang: Lang; token: string }> }) {
  const { lang, token } = await params, gift = await openGift(token);
  if (!gift?.gift || !gift.items) notFound();
  return (
    <div className="wrap max-w-5xl pt-[clamp(4.5rem,8vw,7rem)] pb-24">
      <h1>{gift.name}, this was cooked for you</h1>
      {gift.gift.text && <p lang={gift.gift.lang} className="mt-8 max-w-2xl rounded-[28px] bg-haldi px-7 py-6 font-serif text-[1.8rem] leading-snug">{gift.gift.text}</p>}
      {gift.items.map((i) => {
        const p = bySlug.get(i.product);
        return p && (
          <section key={i.lot} className="mt-12 grid items-start gap-8 md:grid-cols-2">
            <div>
              <div className="tile" style={{ background: tint(p.slug) }}><Jar slug={p.slug} sizes="(max-width: 48rem) 90vw, 460px" className="h-auto w-full" /></div>
              <h2 className="mt-5 text-[2rem]">Keeping it</h2><p className="mt-2">{p.store}</p>
              <h2 className="mt-5 text-[2rem]">Eating it</h2><ul className="mt-2 list-disc pl-5">{p.uses.map((u) => <li key={u}>{u}</li>)}</ul>
            </div>
            <Passport p={p} lang={lang} cook={i.lot.split(":")[1]} />
          </section>
        );
      })}
    </div>
  );
}
