"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { readPerson, sendMessage, type Pick, type Thread } from "@/app/chat-actions";
import type { Lang } from "@/content/types";
import type { Words } from "@/content/words";
import { inr } from "@/lib/dates";
import { setPin, useShop } from "@/lib/store";
import { Jar } from "./ui";
import { Voice } from "./hero";

type Line = { who: "you" | "us" | "person"; text: string; lang?: string; picks?: Pick[] };

export function Chat({ lang, start, base, t, voice }: { lang: Lang; start?: string; base: string; t: Words["chat"]; voice: { speak: string; listening: string; noSpeech: string } }) {
  const { pin } = useShop();
  const [lines, setLines] = useState<Line[]>([]), [text, setText] = useState(""), [busy, setBusy] = useState(false), [waiting, setWaiting] = useState(false);
  const thread = useRef<Thread>(undefined), seen = useRef("0"), end = useRef<HTMLDivElement>(null), sent = useRef(false);

  const send = useCallback(async (value: string) => {
    const said = value.trim();
    if (!said) return;
    setText("");
    setBusy(true);
    setLines((l) => [...l, { who: "you", text: said }]);
    try {
      const r = await sendMessage({ text: said, lang, pin, chat: thread.current });
      if (!r) throw new Error("not answered");
      thread.current = r.chat;
      if (r.pin) setPin(r.pin);
      if (r.person) setWaiting(true);
      setLines((l) => [...l, { who: "us", text: r.text, lang: r.lang, picks: r.picks }]);
    } catch {
      setLines((l) => [...l, { who: "us", text: t.fail }]);
      setText(said);
    }
    setBusy(false);
  }, [lang, pin, t.fail]);

  useEffect(() => {
    if (!start || sent.current) return;
    sent.current = true;
    void send(start);
  }, [start, send]);
  useEffect(() => { if (lines.length) end.current?.scrollIntoView({ block: "nearest" }); }, [lines, busy]);
  useEffect(() => {
    if (!waiting) return;
    const look = setInterval(async () => {
      if (document.hidden || !thread.current) return;
      const fresh = await readPerson(thread.current, seen.current).catch(() => []);
      if (!fresh.length) return;
      seen.current = fresh.at(-1)!.id;
      setLines((l) => [...l, ...fresh.map((m): Line => ({ who: "person", text: m.body }))]);
    }, 8000);
    return () => clearInterval(look);
  }, [waiting]);

  return (
    <div className="max-w-3xl">
      <div role="log" aria-live="polite" className="grid gap-4">
        {!lines.length && (
          <>
            <p className="text-[1.2rem]">{t.hello}</p>
            <ul className="flex flex-wrap gap-2">{t.tries.map((s) => <li key={s}><button type="button" className="chip bg-paper text-left" onClick={() => send(s)}>{s}</button></li>)}</ul>
          </>
        )}
        {lines.map((l, i) => (
          <div key={i} className={l.who === "you" ? "ml-auto max-w-[85%] rounded-[22px] rounded-br-md bg-leaf px-5 py-3 text-white" : `max-w-[92%] rounded-[22px] rounded-bl-md px-5 py-4 ${l.who === "person" ? "bg-haldi" : "bg-paper"}`}>
            <span className="sr-only">{l.who === "you" ? t.you : t.us}: </span>
            <p lang={l.lang} className="whitespace-pre-line">{l.text}</p>
            {l.picks && l.picks.length > 0 && (
              <ul className="mt-4 grid grid-cols-3 gap-3">
                {l.picks.map((p) => <li key={p.slug}><Link href={`${base}/${p.slug}`} className="group block leading-tight"><span className="tile rounded-2xl" style={{ background: p.tint }}><Jar slug={p.slug} sizes="180px" className="h-auto w-full" /></span><span className="mt-2 block font-semibold group-hover:underline">{p.name}</span><span className="tabular-nums">{inr(p.price)}</span></Link></li>)}
              </ul>
            )}
          </div>
        ))}
        {busy && <p className="text-soft">{t.thinking}</p>}
      </div>
      <div ref={end} />
      <form className="mt-8 flex items-center gap-1 rounded-[20px] bg-paper p-1.5 pl-5 shadow-[inset_0_0_0_1.5px_var(--color-line)] focus-within:shadow-[inset_0_0_0_2.5px_var(--color-leaf)]" onSubmit={(e) => { e.preventDefault(); void send(text); }}>
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={600} aria-label={t.type} placeholder={t.type} enterKeyHint="send" autoComplete="off" className="min-h-12 min-w-0 flex-1 bg-transparent outline-none" />
        <Voice lang={`${lang}-IN`} t={voice} onText={setText} />
        <button className="btn btn-dark" disabled={busy}>{t.send}</button>
      </form>
      <div className="mt-3 flex flex-wrap items-center gap-x-6">
        <button type="button" className="link min-h-11" disabled={busy || waiting} onClick={() => send(t.person)}>{t.person}</button>
        <p className="text-[0.95rem] text-soft">{t.machine}</p>
      </div>
    </div>
  );
}
