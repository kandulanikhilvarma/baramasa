import Link from "next/link";
import { products } from "@/content/products";
import { tint } from "@/content/months";
import type { Lang } from "@/content/types";
import { href, words } from "@/content/words";
import { allYear, seasonRuns } from "@/lib/batches";
import { monthName, monthOf, type Day } from "@/lib/dates";

/** A real table, so the season of each food can be read out as well as seen. It starts at this month, so a phone shows what is on now. */
export function Season({ lang, today, limit }: { lang: Lang; today: Day; limit?: number }) {
  const now = monthOf(today), all = Array.from({ length: 12 }, (_, i) => ((now - 1 + i) % 12) + 1);
  const rows = products.filter((p) => !allYear(p)).sort((a, b) => Number(b.months.includes(now)) - Number(a.months.includes(now)) || seasonRuns(a.months)[0][0] - seasonRuns(b.months)[0][0]).slice(0, limit);
  return (
    <div className="relative -mx-5 overflow-x-auto px-5" tabIndex={0} role="region" aria-label={words[lang].nav.season}>
      <table className="w-full min-w-[47rem] table-fixed border-separate border-spacing-y-1.5">
        <thead>
          <tr>
            <th scope="col" className="sticky left-0 z-10 w-40 bg-page md:w-56"><span className="sr-only">{words[lang].cart.items}</span></th>
            {all.map((m) => <th key={m} scope="col" aria-current={m === now ? "date" : undefined} className={`pb-1 text-center text-[0.95rem] ${m === now ? "font-bold" : "font-normal text-soft"}`}><span className={m === now ? "rounded-full bg-haldi px-2.5 py-1" : ""}>{monthName(m, lang, "short")}</span></th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.slug}>
              <th scope="row" className="sticky left-0 z-10 bg-page pr-3 text-left leading-tight font-normal">
                <Link href={href(lang, `/p/${p.slug}`)} className="inline-flex min-h-11 flex-col justify-center underline-offset-4 hover:underline">{p.name[lang]}<small className="text-[0.88rem] text-soft">{p.place}</small></Link>
              </th>
              {all.map((m) => {
                const on = p.months.includes(m), start = on && !p.months.includes(((m + 10) % 12) + 1), end = on && !p.months.includes((m % 12) + 1);
                return (
                  <td key={m} className="p-0">
                    {on && <span className={`block h-9 ${start ? "rounded-l-full" : ""} ${end ? "rounded-r-full" : ""}`} style={{ background: tint(p.slug) }}><span className="sr-only">{words[lang].nav.season}</span></span>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
