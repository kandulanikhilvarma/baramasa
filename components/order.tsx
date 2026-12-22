"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { nextStage, payTest, skipMonth, startRazorpay, writeReview } from "@/app/shop-actions";
import { inr } from "@/lib/dates";

type Ref = { id: string; key: string };

export function Pay({ order, total, seconds, live }: { order: Ref; total: number; seconds: number; live: boolean }) {
  const [left, setLeft] = useState(seconds), [busy, start] = useTransition(), [note, setNote] = useState("");
  useEffect(() => {
    const end = Date.now() + seconds * 1000, tick = setInterval(() => setLeft(Math.max(0, Math.round((end - Date.now()) / 1000))), 1000);
    return () => clearInterval(tick);
  }, [seconds]);

  const razorpay = async () => {
    const charge = await startRazorpay(order);
    if (!charge) return setNote("The payment window did not open. Load the page again.");
    await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "https://checkout.razorpay.com/v1/checkout.js"; s.onload = ok; s.onerror = no; document.head.append(s); });
    const Checkout = (window as unknown as { Razorpay: new (o: object) => { open: () => void } }).Razorpay;
    new Checkout({ key: charge.key, order_id: charge.id, amount: charge.amount, currency: "INR", name: "Baramasa (test)", notes: { order: order.id }, theme: { color: "#3a1210" }, handler: () => { setNote("Paid. Waiting for Razorpay to confirm."); setTimeout(() => location.reload(), 4000); } }).open();
  };
  return (
    <div className="rounded-[24px] bg-haldi p-6">
      <p className="text-[1.2rem] font-semibold">Your jars are held for <span className="tabular-nums">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</span></p>
      <p className="mt-2 mb-5 max-w-[46ch]">{live ? "Razorpay is in test mode. Use a test UPI ID or a test card." : "This button stands in for a UPI app. No bank is contacted and no money moves."}</p>
      <button className="btn btn-dark" disabled={busy || !left} onClick={() => start(async () => { try { if (live) await razorpay(); else await payTest(order); } catch { setNote("That did not go through. Try again."); } })}>{busy ? "Paying" : `Pay ${inr(total)} (test)`}</button>
      <p role="status" className="mt-3 font-semibold">{!left ? "The hold ran out and the jars went back. Order again from the cart." : note}</p>
    </div>
  );
}

export function StepOn({ order, done }: { order: Ref; done: boolean }) {
  const [busy, start] = useTransition();
  return (
    <div className="rounded-[24px] border-2 border-dashed border-soft p-5">
      <p className="font-semibold">Preview tool</p>
      <p className="mt-1 mb-4 max-w-[52ch]">In a real shop the maker moves this along. Here you can, to see what the buyer sees at each step.</p>
      <button className="btn btn-line" disabled={busy || done} onClick={() => start(() => nextStage(order))}>{done ? "Delivered" : "Move it one step"}</button>
    </div>
  );
}

export function PlanMonths({ order, item, months }: { order: Ref; item: string; months: { label: string; food: string; skipped: boolean }[] }) {
  const [busy, start] = useTransition();
  return (
    <ol className="mt-3">
      {months.map((m, i) => (
        <li key={i} className="flex flex-wrap items-center gap-x-4 border-t border-line py-2">
          <span className="w-32 text-soft">{m.label}</span>
          <span className={`flex-1 ${m.skipped ? "text-soft line-through" : ""}`}>{m.food}</span>
          <button className="link min-h-11" disabled={busy} onClick={() => start(() => skipMonth(order, item, i))} aria-label={`${m.skipped ? "Bring back" : "Skip"} ${m.label}`}>{m.skipped ? "Bring back" : "Skip"}</button>
        </li>
      ))}
    </ol>
  );
}

export function ReviewForm({ order, product, name }: { order: Ref; product: string; name: string }) {
  const [state, action, busy] = useActionState(writeReview, null);
  if (state?.ok) return <p role="status" className="mt-4 rounded-2xl bg-mint px-4 py-3">Thank you. A person reads it before it shows on the page.</p>;
  return (
    <form action={action} className="mt-5 max-w-lg rounded-[24px] bg-paper p-5">
      <p className="font-semibold">How was the {name}?</p>
      <input type="hidden" name="id" value={order.id} /><input type="hidden" name="key" value={order.key} /><input type="hidden" name="product" value={product} />
      <fieldset className="my-3 flex gap-1">
        <legend className="sr-only">Stars</legend>
        {[1, 2, 3, 4, 5].map((n) => <label key={n} className="chip px-4"><input type="radio" name="stars" value={n} required className="sr-only" /><span aria-hidden="true">{n}★</span><span className="sr-only">{n} of 5</span></label>)}
      </fieldset>
      <label className="label" htmlFor={`b-${product}`}>What would you tell a friend?</label>
      <textarea id={`b-${product}`} name="body" required minLength={10} maxLength={600} rows={3} className="field" />
      <label className="label mt-3" htmlFor={`n-${product}`}>Name to show</label>
      <input id={`n-${product}`} name="name" required maxLength={40} className="field max-w-60" />
      <p role="alert" className="mt-2 font-semibold text-chilli">{state?.error}</p>
      <button className="btn btn-dark mt-2" disabled={busy}>Send review</button>
    </form>
  );
}
