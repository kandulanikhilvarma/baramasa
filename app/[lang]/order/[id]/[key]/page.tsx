import Link from "next/link";
import { notFound } from "next/navigation";
import { Pay, PlanMonths, ReviewForm, StepOn } from "@/components/order";
import { Jar } from "@/components/ui";
import { tint } from "@/content/months";
import { bySlug } from "@/content/products";
import { tastingBySlug } from "@/content/tastings";
import type { Lang, Mode } from "@/content/types";
import { fill, href, words } from "@/content/words";
import { fmtDay, fmtLong, inr, monthName, monthOf } from "@/lib/dates";
import { planJars } from "@/lib/plan";
import { getOrder, giftToken, stages, type Stage } from "@/lib/server/orders";
import { razorpayReady } from "@/lib/server/razorpay";
import { currentUser } from "@/lib/server/session";
import { site } from "@/lib/site";

export const metadata = { title: "Your order", robots: { index: false }, referrer: "no-referrer" as const };
const label: Record<Stage, string> = { booked: "Booked", cooked: "Cooked", packed: "Packed", on_the_way: "On the way", delivered: "Delivered" };

export default async function OrderPage({ params }: { params: Promise<{ lang: Lang; id: string; key: string }> }) {
  const { lang, id, key } = await params, order = await getOrder(id, key, await currentUser()), t = words[lang];
  if (!order) notFound();
  const ref = { id, key }, paid = order.status === "paid", total = order.items + order.delivery;
  const title = { held: "Pay to book your jars", paid: "Booked. The kitchen has your name.", expired: "The hold ran out", cancelled: "This order was cancelled", refund_due: "Paid too late, refund due" }[order.status];
  return (
    <div className="wrap max-w-5xl pt-[clamp(4.5rem,8vw,7rem)] pb-24">
      <h1>{title}</h1>
      <p className="mt-3 text-soft">Order {id.slice(0, 8)}. Keep this page&rsquo;s link: it opens your order without a password.</p>
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {order.status === "held" && <Pay order={ref} total={total} seconds={order.secondsLeft} live={razorpayReady()} />}
        {order.status === "expired" && <p className="rounded-[24px] bg-mint p-6">Fifteen minutes passed without a payment, so the jars went back on the shelf. <Link className="link" href={href(lang, "/shop")}>Choose again</Link></p>}
        {order.status === "refund_due" && <p className="rounded-[24px] bg-mint p-6">Your payment arrived after the batch had filled. In a real shop the full amount goes back the same day.</p>}
        {paid && <StepOn order={ref} done={order.parcels.every((p) => p.stage === "delivered")} />}
        <dl className="grid h-fit grid-cols-[1fr_auto] gap-y-1.5 rounded-[24px] bg-paper p-6 tabular-nums">
          <dt>{t.cart.items}</dt><dd className="text-right">{inr(order.items)}</dd><dt>{t.cart.delivery}</dt><dd className="text-right">{order.delivery ? inr(order.delivery) : t.cart.free}</dd><dt className="font-semibold">{t.cart.total}</dt><dd className="text-right font-semibold">{inr(total)}</dd>
        </dl>
      </div>

      {order.parcels.map((p) => {
        const at = stages.indexOf(p.stage), jars = p.items.filter((i) => i.kind === "jar");
        return (
          <section key={p.id} className="mt-12 border-t border-line pt-8">
            <h2 className="text-[2rem]">{fill(t.cart.for, { name: p.name })}</h2>
            <p className="mt-1 text-soft">{p.address}, {p.pincode}</p>
            {paid && (
              <ol className="mt-6 grid grid-cols-5" aria-label="Progress">
                {stages.map((s, i) => (
                  <li key={s} aria-current={i === at ? "step" : undefined} className="relative pt-7 pr-2 text-[0.92rem] leading-tight">
                    <span className={`absolute top-2 left-0 h-1.5 w-full ${i <= at ? "bg-leaf" : "bg-ash"}`} aria-hidden="true" /><span className={`absolute top-0 left-0 h-5.5 w-5.5 rounded-full ${i <= at ? "bg-leaf" : "bg-line"}`} aria-hidden="true" />
                    <span className={i === at ? "font-bold" : i < at ? "" : "text-soft"}>{label[s]}</span>
                  </li>
                ))}
              </ol>
            )}
            <ul className="mt-6 grid gap-6">
              {p.items.map((i) => {
                const food = bySlug.get(i.product), cook = i.lot?.split(":")[1];
                return (
                  <li key={i.id} className="grid grid-cols-[5rem_1fr] gap-4">
                    <span className="tile h-fit rounded-2xl" style={{ background: food ? tint(food.slug) : "#F4B70A" }}><Jar slug={food?.slug ?? "nolen-gur"} sizes="80px" className="h-auto w-full" /></span>
                    <div className="leading-snug">
                      <p className="font-serif text-[1.4rem] leading-tight">{food ? food.name[lang] : (tastingBySlug.get(i.product)?.title ?? `${t.footer.plans}, ${i.extra?.months}`)}{i.qty > 1 && `, ${i.qty}`}</p>
                      {food && cook && <p>{i.arrive ? fill(t.card.cooked, { cook: fmtDay(cook, lang), arrive: fmtDay(i.arrive, lang) }) : fill(t.card.cookedOnly, { cook: fmtDay(cook, lang) })}</p>}
                      {i.kind === "seat" && cook && <p>{fmtLong(cook, lang)}, {tastingBySlug.get(i.product)?.hours}. {tastingBySlug.get(i.product)?.town}</p>}
                      {food && paid && <p className="mt-1 max-w-[56ch] text-soft">{food.store}</p>}
                      {i.kind === "plan" && i.extra && <PlanMonths order={ref} item={i.id} months={planJars(i.extra.mode as Mode | "any", i.extra.months, i.extra.from).map((j, n) => ({ label: monthName(monthOf(j.batch.cook), lang), food: j.product.name[lang], skipped: i.extra!.skip.includes(n) }))} />}
                      {food && p.stage === "delivered" && (order.reviewed.includes(food.slug) ? <p className="mt-2 text-leaf">Review sent.</p> : <ReviewForm order={ref} product={food.slug} name={food.name.en} />)}
                    </div>
                  </li>
                );
              })}
            </ul>
            {p.gift && paid && jars.length > 0 && <p className="mt-5"><a className="link" href={`${site.url}${href(lang, `/g/${giftToken(p.id)}`)}`}>See the page {p.name} gets from the card</a></p>}
          </section>
        );
      })}
    </div>
  );
}
