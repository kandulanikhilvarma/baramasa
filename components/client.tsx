"use client";

import { usePathname } from "next/navigation";
import { useId, useRef, useState } from "react";
import { langs, type Lang } from "@/content/types";
import { validPin } from "@/lib/pincode";
import { count, setPin, useShop } from "@/lib/store";

const fillPin = (s: string, pin: string) => s.replace("{pin}", pin);

export function CartCount() {
  const n = count(useShop());
  return n ? <span className="ml-1 grid h-6 min-w-6 place-items-center rounded-full bg-glaze px-1.5 text-sm text-cream">{n}</span> : null;
}

export function LangLinks({ lang, names, label }: { lang: Lang; names: Record<Lang, string>; label: string }) {
  const path = usePathname().replace(/^\/(en|te|hi)(?=\/|$)/, "") || "/";
  return (
    <ul className="flex" aria-label={label}>
      {langs.map((l) => (
        <li key={l}>
          <a href={l === "en" ? path : path === "/" ? `/${l}` : `/${l}${path}`} hrefLang={l} lang={l} aria-current={l === lang ? "true" : undefined} className="inline-flex min-h-11 items-center px-2 font-[system-ui] text-[0.95rem] aria-[current]:underline aria-[current]:decoration-haldi aria-[current]:decoration-2 aria-[current]:underline-offset-8">
            {names[l]}
          </a>
        </li>
      ))}
    </ul>
  );
}

export type PinWords = { set: string; to: string; label: string; hint: string; save: string; bad: string; close: string };

/** An action, not onSubmit: React keeps a press made before the page has loaded and runs it afterwards. */
export function PinForm({ t, done, autoFocus }: { t: PinWords; done?: () => void; autoFocus?: boolean }) {
  const { pin } = useShop();
  const [wrong, setWrong] = useState<string>();
  const bad = wrong !== undefined;
  const id = useId();
  return (
    <form
      noValidate
      action={(data) => {
        const value = String(data.get("pin")).replace(/\s/g, "");
        if (!validPin(value)) return setWrong(value);
        setWrong(undefined);
        setPin(value);
        done?.();
      }}
    >
      <label className="label" htmlFor={id}>{t.label}</label>
      <div className="flex gap-2">
        <input key={pin} id={id} name="pin" className="field max-w-40 tabular-nums" inputMode="numeric" autoComplete="postal-code" maxLength={7} defaultValue={wrong ?? pin} autoFocus={autoFocus} aria-invalid={bad} aria-describedby={`${id}-hint`} />
        <button className="btn btn-dark">{t.save}</button>
      </div>
      <p id={`${id}-hint`} role={bad ? "alert" : undefined} className={`mt-2 text-[0.95rem] ${bad ? "font-semibold text-chilli" : "text-soft"}`}>{bad ? t.bad : t.hint}</p>
    </form>
  );
}

export function PinButton({ t }: { t: PinWords }) {
  const { pin } = useShop();
  const box = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => box.current?.showModal()} className="min-h-11 rounded-full px-3 whitespace-nowrap sm:px-4 shadow-[inset_0_0_0_1.5px_#ffffff66] hover:bg-white/10">{pin ? fillPin(t.to, pin) : t.set}</button>
      <dialog ref={box} aria-label={t.label} onClick={(e) => e.target === e.currentTarget && box.current?.close()} className="m-auto w-[min(26rem,92vw)] rounded-3xl bg-paper p-0 text-ink backdrop:bg-glaze/60">
        <div className="p-6">
          <PinForm t={t} autoFocus done={() => box.current?.close()} />
          <button type="button" className="link mt-4 min-h-11" onClick={() => box.current?.close()}>{t.close}</button>
        </div>
      </dialog>
    </>
  );
}
