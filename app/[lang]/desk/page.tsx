import { closeDesk, judgeReview, moveParcel, sendReply, setBatch } from "@/app/desk-actions";
import { DeskLock } from "@/components/desk-lock";
import { bySlug, products } from "@/content/products";
import { canBook, nextBatches } from "@/lib/batches";
import { fmtDay, todayIST } from "@/lib/dates";
import { sql, stock as readStock } from "@/lib/server/db";
import { stages } from "@/lib/server/orders";
import { isDesk } from "@/lib/server/session";
import { whatsappReady } from "@/lib/server/whatsapp";

export const metadata = { title: "Maker desk", robots: { index: false } };
const stageName = { booked: "Booked", cooked: "Cooked", packed: "Packed", on_the_way: "On the way", delivered: "Delivered" };

export default async function Desk() {
  const open = await isDesk(), today = todayIST(), stock = await readStock(), db = sql();
  const [[n], queue, parcels, talks, reviews] = await Promise.all([
    db`select (select count(*)::int from parcels p join orders o on o.id = p.order_id where o.status = 'paid') as paid, (select count(*)::int from messages where state = 'draft') as drafts, (select count(*)::int from chats where needs_person) as asked, (select count(*)::int from reviews where state = 'waiting') as reviews`,
    db`select product, count(*)::int as n from waiting group by product order by n desc limit 12`,
    open ? db`select p.id::text, split_part(p.name, ' ', 1) as name, p.pincode, p.stage, string_agg(i.qty || ' ' || i.product, ', ') as what from parcels p join orders o on o.id = p.order_id join items i on i.parcel_id = p.id where o.status = 'paid' and p.stage <> 'delivered' group by p.id order by min(i.arrive) limit 40` : [],
    open ? db`select c.id, c.channel, m.id::text as draft, coalesce(m.body, '') as body, (select body from messages b where b.chat_id = c.id and b.who = 'buyer' order by b.id desc limit 1) as asked from chats c left join messages m on m.chat_id = c.id and m.state = 'draft' where c.needs_person or m.id is not null order by c.updated_at limit 30` : [],
    open ? db`select id::text, product, name, stars, body from reviews where state = 'waiting' order by id limit 30` : [],
  ]);
  const batches = products.flatMap((p) => nextBatches(p, today, 2).filter((b) => canBook(b, today)).map((b) => ({ ...b, p }))).sort((a, b) => a.cook.localeCompare(b.cook));
  const facts = [["Parcels paid for", n.paid], ["Replies to approve", n.drafts], ["Asked for a person", n.asked], ["Reviews to read", n.reviews]];
  return (
    <div className="wrap pt-[clamp(4.5rem,8vw,7rem)] pb-24">
      <h1>Maker desk</h1>
      <p className="mt-4 mb-8 max-w-[58ch] text-soft">What a kitchen sees. Anyone can look at the counts. Changing a batch, answering a buyer or approving a review needs the desk code.</p>
      {open ? <form action={closeDesk}><button className="btn btn-line">Lock the desk</button></form> : <DeskLock />}

      <dl className="mt-12 grid max-w-3xl grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-4">{facts.map(([k, v]) => <div key={k} className="flex flex-col-reverse justify-end"><dt className="leading-tight text-soft">{k}</dt><dd className="font-serif text-[2.6rem] leading-none tabular-nums">{v}</dd></div>)}</dl>

      {open && (
        <>
          <section className="mt-14">
            <h2>Waiting for an answer</h2>
            {!whatsappReady() && <p className="mt-2 text-soft">WhatsApp is not connected yet. Web chats still arrive here.</p>}
            {talks.length ? talks.map((m) => (
              <form key={m.draft ?? m.id} action={sendReply} className="mt-5 max-w-3xl rounded-[24px] bg-paper p-5">
                <input type="hidden" name="chat" value={m.id} />{m.draft && <input type="hidden" name="draft" value={m.draft} />}
                <p><strong>{m.channel === "whatsapp" ? "WhatsApp" : "Web"} buyer:</strong> {m.asked}</p>
                <label className="label mt-3" htmlFor={`r${m.draft ?? m.id}`}>Reply</label>
                <textarea id={`r${m.draft ?? m.id}`} name="body" rows={4} required maxLength={2000} defaultValue={m.body} className="field" />
                <div className="mt-3 flex gap-3"><button name="go" value="send" className="btn btn-dark">Send</button>{m.draft && <button name="go" value="drop" className="btn btn-line">Discard</button>}</div>
              </form>
            )) : <p className="mt-3">Nobody is waiting.</p>}
          </section>
          <section className="mt-14">
            <h2>Reviews to read</h2>
            {reviews.length ? <ul className="mt-4 max-w-3xl">{reviews.map((r) => <li key={r.id} className="border-t border-line py-4"><p><strong>{r.name}</strong>, {r.stars} of 5, {bySlug.get(r.product)?.name.en}</p><p>{r.body}</p><form action={judgeReview} className="mt-2 flex gap-3"><input type="hidden" name="id" value={r.id} /><button name="state" value="shown" className="btn btn-dark">Show it</button><button name="state" value="hidden" className="btn btn-line">Hide it</button></form></li>)}</ul> : <p className="mt-3">None waiting.</p>}
          </section>
          <section className="mt-14">
            <h2>Parcels to move</h2>
            {parcels.length ? <ul className="mt-4 max-w-4xl">{parcels.map((p) => <li key={p.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line py-3"><span className="min-w-40 flex-1"><strong>{p.name}</strong>, {p.pincode}<br /><span className="text-soft">{p.what}</span></span><form action={moveParcel} className="flex gap-2"><input type="hidden" name="id" value={p.id} /><select name="stage" defaultValue={p.stage} aria-label={`Stage for ${p.name}`} className="field w-auto">{stages.map((s) => <option key={s} value={s}>{stageName[s]}</option>)}</select><button className="btn btn-line">Save</button></form></li>)}</ul> : <p className="mt-3">No open parcels.</p>}
          </section>
        </>
      )}

      <section className="mt-14">
        <h2>Batches people can book</h2>
        <ul className="mt-4 max-w-4xl">
          {batches.map((b) => {
            const s = stock[b.id], left = s?.left ?? b.jars;
            return (
              <li key={b.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line py-3">
                <span className="w-20 tabular-nums">{fmtDay(b.cook)}</span><span className="min-w-40 flex-1 font-serif text-[1.3rem]">{b.p.name.en}</span>
                <span className={s?.closed ? "font-semibold text-chilli" : "text-soft"}>{s?.closed ? "Closed" : `${left} left`}</span>
                {open && <form action={setBatch} className="flex items-center gap-3"><input type="hidden" name="slug" value={b.slug} /><input type="hidden" name="day" value={b.cook} /><input name="jars" type="number" min={0} max={500} defaultValue={b.jars} aria-label={`Jars in ${b.p.name.en}, ${b.cook}`} className="field w-24" /><label className="flex min-h-11 items-center gap-2"><input type="checkbox" name="closed" defaultChecked={s?.closed} className="h-5 w-5 accent-leaf" />Closed</label><button className="btn btn-line">Save</button></form>}
              </li>
            );
          })}
        </ul>
      </section>
      <section className="mt-14"><h2>People in the queue</h2>{queue.length ? <ul className="mt-4 max-w-lg">{queue.map((q) => <li key={q.product} className="flex justify-between border-t border-line py-3"><span>{bySlug.get(q.product)?.name.en}</span><span className="tabular-nums">{q.n}</span></li>)}</ul> : <p className="mt-3">Nobody yet.</p>}</section>
    </div>
  );
}
