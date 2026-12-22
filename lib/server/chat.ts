import "server-only";
import { answer, type Reply } from "../concierge";
import type { Lang } from "@/content/types";
import { todayIST } from "../dates";
import { rank } from "../search";
import { understand } from "../understand";
import { hasAi, refine } from "./ai";
import { stock } from "./db";

/** The rules answer first. The model is asked only when the rules found nothing close, which keeps a free plan going further. */
export async function reply(text: string, lang: Lang, pin?: string): Promise<Reply> {
  const today = todayIST(), lots = await stock();
  let wish = understand(text, today);
  if (hasAi()) {
    const first = rank(wish, today);
    if (first.loose || !first.hits.length) wish = await refine(text, wish);
  }
  return answer(text, { today, lang, stock: lots, pin, wish });
}
