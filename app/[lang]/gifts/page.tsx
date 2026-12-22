import { GiftBuilder } from "@/components/gifts";
import { nextFestivals } from "@/content/festivals";
import { products } from "@/content/products";
import { href, words } from "@/content/words";
import { nextBatches, status } from "@/lib/batches";
import { todayIST } from "@/lib/dates";
import { priceOn } from "@/lib/price";
import { stock as readStock } from "@/lib/server/db";
import { rates } from "@/lib/server/rates";
import { meta, type LangParams } from "@/lib/site";

export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return meta(lang, "/gifts", words[lang].gifts.title, words[lang].gifts.sub);
}
export default async function Gifts({ params, searchParams }: LangParams & { searchParams: Promise<{ by?: string }> }) {
  const { lang } = await params, { by } = await searchParams, t = words[lang], today = todayIST(), [stock, money] = await Promise.all([readStock(), rates()]);
  const festivals = nextFestivals(today, 8).map((f) => ({ key: f.key, name: f.name[lang], day: f.day }));
  const foods = products.flatMap((p) => {
    const b = nextBatches(p, today, 4).find((x) => ["open", "few"].includes(status(x, stock[x.id], today)));
    return b ? [{ slug: p.slug, cook: b.cook, price: priceOn(p, today) }] : [];
  });
  return (
    <div className="wrap pt-[clamp(4.5rem,8vw,7rem)] pb-24">
      <h1 className="max-w-[16ch]">{t.gifts.title}</h1>
      <p className="mt-4 mb-12 max-w-[52ch] text-soft">{t.gifts.sub}</p>
      <GiftBuilder lang={lang} foods={foods} festivals={festivals} by={festivals.some((f) => f.key === by) ? by : undefined} rates={money} cartHref={href(lang, "/cart")} t={{ gifts: t.gifts, stale: t.item.stale, remove: t.cart.remove, pin: t.cart.pin, badPin: t.pin.bad, goCart: t.item.goCart }} />
    </div>
  );
}
