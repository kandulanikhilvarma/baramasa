import { Cart } from "@/components/cart";
import { href, words } from "@/content/words";
import { todayIST } from "@/lib/dates";
import type { LangParams } from "@/lib/site";

export const revalidate = 300;
export async function generateMetadata({ params }: LangParams) {
  return { title: words[(await params).lang].cart.title, robots: { index: false } };
}
export default async function CartPage({ params }: LangParams) {
  const { lang } = await params, t = words[lang];
  return (
    <div className="wrap pt-[clamp(4.5rem,8vw,7rem)] pb-24">
      <Cart lang={lang} today={todayIST()} home={href(lang, "/shop")} orderBase={href(lang, "/order")} t={{ cart: t.cart, card: t.card, item: { qty: t.item.qty, less: t.item.less, more: t.item.more }, modes: t.modes, plan: t.footer.plans, seat: t.footer.tastings }} />
    </div>
  );
}
