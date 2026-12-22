import { Chat } from "@/components/chat";
import { href, words } from "@/content/words";
import { meta, type LangParams } from "@/lib/site";

export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return meta(lang, "/ask", words[lang].chat.title, words[lang].home.talkSub);
}
export default async function Ask({ params, searchParams }: LangParams & { searchParams: Promise<{ q?: string | string[] }> }) {
  const { lang } = await params, { q } = await searchParams, t = words[lang];
  return (
    <div className="wrap pt-[clamp(4.5rem,8vw,7rem)] pb-24">
      <h1 className="mb-8 max-w-[18ch]">{t.chat.title}</h1>
      <Chat lang={lang} start={typeof q === "string" ? q.slice(0, 600) : undefined} base={href(lang, "/p")} t={t.chat} voice={{ speak: t.hero.speak, listening: t.hero.listening, noSpeech: t.hero.noSpeech }} />
    </div>
  );
}
