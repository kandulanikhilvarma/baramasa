import type { Tasting } from "@/content/tastings";
import { addDays, weekday, weekIndex, type Day } from "./dates";

export const tastingDays = (t: Tasting, today: Day, count = 3): Day[] =>
  Array.from({ length: 90 }, (_, i) => addDays(today, i + 1)).filter((d) => weekday(d) === t.weekday && weekIndex(d) % t.everyWeeks === 0).slice(0, count);
