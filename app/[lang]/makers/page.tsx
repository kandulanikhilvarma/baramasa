import Link from "next/link";
import { Jar } from "@/components/ui";
import { makers } from "@/content/makers";
import { tint } from "@/content/months";
import { products } from "@/content/products";
import { href, words } from "@/content/words";
import { meta, type LangParams } from "@/lib/site";

export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return meta(lang, "/makers", words[lang].footer.makers, "Sample kitchens that show what a real maker's page will hold.");
}
export default async function Makers({ params }: LangParams) {
  const { lang } = await params;
  return (
    <div className="wrap pt-[clamp(4.5rem,8vw,7rem)] pb-24">
      <h1>{words[lang].footer.makers}</h1>
      <p className="mt-4 max-w-[56ch] text-soft">These kitchens are invented. They show what a real page will hold: who cooks, how, on which day and in which languages you can talk to them. We do not put a stranger&rsquo;s photo on a made-up name, so you will not see faces here yet.</p>
      <ul className="mt-12 grid gap-x-10 gap-y-10 md:grid-cols-2">
        {makers.map((m) => {
          const own = products.filter((p) => p.maker === m.slug);
          return (
            <li key={m.slug}>
              <Link href={href(lang, `/makers/${m.slug}`)} className="group grid grid-cols-[7.5rem_1fr] items-start gap-5">
                <span className="tile" style={{ background: tint(own[0].slug) }}><Jar slug={own[0].slug} sizes="120px" className="h-auto w-full" /></span>
                <span><span className="block font-serif text-[1.6rem] leading-tight decoration-2 underline-offset-4 group-hover:underline">{m.name}</span><span className="text-soft">{m.place}. {own.map((p) => p.name[lang]).join(", ")}</span><span className="mt-1.5 line-clamp-2 block leading-snug">{m.about}</span></span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
