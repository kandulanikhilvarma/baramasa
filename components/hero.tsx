"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { questions } from "@/content/words";
import { Jar } from "./ui";

export type Month = { slug: string; colour: string; long: string; short: string; name: string; when: string; go: string; href: string };
type Words = { sub: string; ask: string; find: string; speak: string; listening: string; noSpeech: string; inJar: string; months: string; hold: string };

type Recognizer = { lang: string; interimResults: boolean; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; onerror: () => void; start: () => void };

/** Fills an input by voice where the browser can listen. */
export function Voice({ onText, lang, t }: { onText: (s: string) => void; lang: string; t: Pick<Words, "speak" | "listening" | "noSpeech"> }) {
  const [mode, setMode] = useState<"idle" | "on" | "none">("idle");
  const listen = () => {
    const w = window as unknown as { SpeechRecognition?: new () => Recognizer; webkitSpeechRecognition?: new () => Recognizer };
    const Speech = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Speech) return setMode("none");
    const r = new Speech();
    r.lang = lang;
    r.interimResults = false;
    r.onresult = (e) => onText(e.results[0][0].transcript);
    r.onend = () => setMode((m) => (m === "on" ? "idle" : m));
    r.onerror = () => setMode("none");
    r.start();
    setMode("on");
  };
  return (
    <>
      <button type="button" onClick={listen} aria-pressed={mode === "on"} className="grid h-12 w-12 shrink-0 place-items-center rounded-full hover:bg-ash aria-pressed:bg-leaf aria-pressed:text-white" aria-label={t.speak}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" stroke="none" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
      </button>
      <span role="status" className="sr-only">{mode === "on" ? t.listening : mode === "none" ? t.noSpeech : ""}</span>
    </>
  );
}

export function Hero({ months, now, start, action, t }: { months: Month[]; now: number; start: string; action: string; t: Words }) {
  const [m, setM] = useState(now);
  const [q, setQ] = useState(() => questions.find((x) => x.lang === start) ?? questions[0]);
  const input = useRef<HTMLInputElement>(null), strip = useRef<HTMLDivElement>(null);
  const month = months[m - 1];
  // On a phone the strip scrolls. Start it at this month.
  useEffect(() => {
    const s = strip.current, b = s?.children[now - 1] as HTMLElement | undefined;
    if (s && b) s.scrollLeft = b.offsetLeft - (s.clientWidth - b.offsetWidth) / 2;
  }, [now]);
  const choose = (n: number, focus = false) => {
    setM(n);
    const b = strip.current?.children[n - 1] as HTMLElement | undefined;
    if (focus) b?.focus();
    b?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  };
  return (
    <section className="hero" style={{ "--month": month.colour } as React.CSSProperties}>
      <div className="wrap grid items-center pt-[clamp(3.6rem,6vw,5rem)] md:grid-cols-[1.2fr_1fr] md:gap-4">
        <div className="pb-6 md:pb-10">
          <h1 className="question" lang={q.lang}>{q.q}</h1>
          <div className="mt-4 mb-5 flex flex-wrap gap-x-1" role="group" aria-label={t.hold}>
            {questions.map((x) => (
              <button key={x.lang} type="button" lang={x.lang} aria-pressed={x.lang === q.lang} onClick={() => setQ(x)} className="min-h-11 rounded-full px-3 font-[system-ui] text-[0.95rem] hover:bg-white/30 aria-pressed:bg-glaze aria-pressed:text-cream">{x.name}</button>
            ))}
          </div>
          <form action={action} role="search" className="flex max-w-[36rem] items-center gap-1 rounded-[1.4rem] bg-paper p-1.5 focus-within:outline-3 focus-within:outline-offset-3">
            <input ref={input} name="q" required maxLength={300} aria-label={t.ask} placeholder={q.hint} lang={q.lang} autoComplete="off" enterKeyHint="search" className="min-h-12 w-0 flex-1 bg-transparent px-4 font-sans outline-none placeholder:text-[#75615a]" />
            <Voice lang={q.speech} t={t} onText={(s) => { if (input.current) { input.current.value = s; input.current.form?.requestSubmit(); } }} />
            <button className="btn btn-dark">{t.find}</button>
          </form>
          <p className="mt-5 max-w-[50ch] leading-normal">{t.sub}</p>
        </div>
        <div className="relative mx-auto -mt-2 w-full max-w-[19rem] md:max-w-[27rem]">
          <Link href={month.href} className="group block" key={month.slug}>
            <Jar slug={month.slug} eager={m === now} sizes="(max-width: 48rem) 304px, 432px" className={`h-auto w-full ${m === now ? "" : "swap"}`} />
            <span className="mb-3 block text-center md:mb-4" aria-live="polite">
              <span className="block leading-tight">{t.inJar.replace("{month}", month.long)}</span>
              <span className="block font-serif text-[1.9rem] leading-tight">{month.name}</span>
              <span className="mt-1 block font-semibold underline decoration-2 underline-offset-4 group-hover:decoration-4">{month.go}</span>
            </span>
          </Link>
        </div>
      </div>
      <div className="wrap">
        <div
          ref={strip} className="strip" role="radiogroup" aria-label={t.months}
          onKeyDown={(e) => {
            const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
            if (step) { e.preventDefault(); choose(((m - 1 + step + 12) % 12) + 1, true); }
          }}
        >
          {months.map((x, i) => (
            <button key={x.slug} type="button" role="radio" aria-checked={i + 1 === m} aria-label={x.long} tabIndex={i + 1 === m ? 0 : -1} onClick={() => choose(i + 1)}>
              <i style={{ backgroundPositionX: `${(i / 11) * 100}%` }} />
              <span className="flex min-h-9 items-center text-[0.95rem]" aria-hidden="true">{x.short}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
