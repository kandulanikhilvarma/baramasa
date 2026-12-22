import Link from "next/link";
import { forgetMe, signOut } from "@/app/passkey-actions";
import { Passkey } from "@/components/passkey";
import type { Lang } from "@/content/types";
import { href, words } from "@/content/words";
import { fmtDay, inr } from "@/lib/dates";
import { sql } from "@/lib/server/db";
import { currentUser } from "@/lib/server/session";

export const metadata = { title: "Your orders", robots: { index: false } };
const state: Record<string, string> = { held: "Waiting for payment", paid: "Booked", expired: "Hold ran out", cancelled: "Cancelled", refund_due: "Refund due" };

export default async function You({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params, id = await currentUser();
  const [user] = id ? await sql()`select name from users where id = ${id}::uuid` : [];
  const orders = user ? await sql()`select id, status, items_total + delivery as total, to_char(created_at at time zone 'Asia/Kolkata', 'YYYY-MM-DD') as day from orders where user_id = ${id}::uuid order by created_at desc limit 50` : [];
  return (
    <div className="wrap pt-[clamp(4.5rem,8vw,7rem)] pb-24">
      <h1>{user ? `Namaste, ${user.name}` : "Sign in without a password"}</h1>
      {!user ? (
        <><p className="mt-4 mb-10 max-w-[54ch] text-soft">No password and no OTP. You do not need an account to order: every order has its own private link. Signing in keeps them in one place.</p><Passkey /></>
      ) : (
        <>
          {orders.length ? (
            <ul className="mt-8 max-w-2xl">
              {orders.map((o) => (
                <li key={o.id} className="border-t border-line"><Link href={href(lang, `/order/${o.id}/mine`)} prefetch={false} className="grid min-h-14 grid-cols-[1fr_auto_auto] items-center gap-6 hover:underline"><span>{fmtDay(o.day, lang)}, order {String(o.id).slice(0, 8)}</span><span className="text-soft">{state[o.status]}</span><span className="font-semibold tabular-nums">{inr(o.total)}</span></Link></li>
              ))}
            </ul>
          ) : <p className="mt-6">Orders you place while signed in show up here. <Link className="link" href={href(lang, "/shop")}>{words[lang].cart.browse}</Link></p>}
          <div className="mt-10 flex flex-wrap gap-3"><form action={signOut}><button className="btn btn-line">Sign out</button></form><form action={forgetMe}><button className="btn btn-line">Delete my account</button></form></div>
        </>
      )}
    </div>
  );
}
