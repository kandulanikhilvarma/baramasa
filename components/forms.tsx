"use client";

import { useActionState, useId } from "react";
import { joinCircle, joinQueue, type FormState } from "@/app/actions";

type Words = { contact: string; consent: string; go: string; done: string };

/** Works without JavaScript too: the action runs on the server either way. */
export function ContactForm({ product, lang, t }: { product?: string; lang: string; t: Words }) {
  const [state, action, busy] = useActionState<FormState, FormData>(product ? joinQueue : joinCircle, null);
  const id = useId();
  if (state?.ok) return <p role="status" className="rounded-2xl bg-mint px-5 py-4 font-semibold text-ink">{t.done}</p>;
  return (
    <form action={action} className="max-w-md">
      {product && <input type="hidden" name="product" value={product} />}
      <input type="hidden" name="lang" value={lang} />
      <label className="label" htmlFor={id}>{t.contact}</label>
      <input id={id} name="contact" required maxLength={120} className="field text-ink" autoComplete="email" aria-invalid={Boolean(state?.error)} aria-describedby={`${id}-e`} />
      <label className="mt-2 flex min-h-11 items-center gap-3"><input type="checkbox" name="consent" value="yes" required className="h-5 w-5 accent-leaf" />{t.consent}</label>
      <p id={`${id}-e`} role="alert" className="font-semibold">{state?.error}</p>
      <button className="btn btn-dark mt-2" disabled={busy}>{t.go}</button>
    </form>
  );
}
