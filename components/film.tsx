import { SCENES } from "@/art/film/script.mjs";
import type { Words } from "@/content/words";

/** Waits for a press: nothing but the first picture loads before that, and it needs no JavaScript. */
export function Film({ t }: { t: Words["film"] }) {
  return (
    <section id="film" className="wrap pt-[clamp(3.5rem,7vw,6.5rem)]" aria-labelledby="film-title">
      <div className="mb-8 grid items-end gap-4 md:grid-cols-2 md:gap-12">
        <h2 id="film-title">{t.title}</h2>
        <p className="max-w-[52ch] text-soft">{t.sub}</p>
      </div>
      <video controls playsInline preload="none" poster="/film/poster.webp" width={1920} height={1080} aria-label={t.label} className="block aspect-video h-auto w-full rounded-[24px] bg-glaze">
        <source src="/film/baramasa.mp4" type="video/mp4" />
        <track kind="captions" src="/film/baramasa.vtt" srcLang="en" label="English" />
      </video>
      <details className="mt-4">
        <summary className="link inline-flex min-h-11 cursor-pointer items-center">{t.read}</summary>
        <div lang="en" className="mt-2 grid max-w-[62ch] gap-2">{SCENES.map((s) => <p key={s.id}>{s.lines.map((l) => l.text).join(" ")}</p>)}</div>
      </details>
      <p className="mt-2 text-[0.95rem] text-soft">{t.voice}</p>
    </section>
  );
}
