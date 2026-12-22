/** Days are plain YYYY-MM-DD strings in Indian time, so no page depends on the server's clock zone. */
export type Day = string;

const MS = 86_400_000;
const at = (d: Day) => Date.parse(`${d}T00:00:00Z`);
const day = (ms: number): Day => new Date(ms).toISOString().slice(0, 10);

export const todayIST = (now = Date.now()): Day => day(now + 330 * 60_000);
export const addDays = (d: Day, n: number): Day => day(at(d) + n * MS);
export const daysBetween = (a: Day, b: Day) => Math.round((at(b) - at(a)) / MS);
export const weekday = (d: Day) => new Date(at(d)).getUTCDay();
export const monthOf = (d: Day) => Number(d.slice(5, 7));
/** Whole weeks since a fixed Sunday, so "every second week" means the same thing to everyone. */
export const weekIndex = (d: Day) => Math.floor((at(d) - Date.UTC(2023, 0, 1)) / (7 * MS));

const locale = { en: "en-IN", te: "te-IN", hi: "hi-IN" } as const;
type L = keyof typeof locale;

export const fmtDay = (d: Day, lang: L = "en", opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) =>
  new Intl.DateTimeFormat(locale[lang], { timeZone: "UTC", ...opts }).format(at(d));
export const fmtLong = (d: Day, lang: L = "en") => fmtDay(d, lang, { weekday: "long", day: "numeric", month: "long" });
export const monthName = (m: number, lang: L = "en", style: "long" | "short" = "long") =>
  new Intl.DateTimeFormat(locale[lang], { timeZone: "UTC", month: style }).format(Date.UTC(2027, m - 1, 1));
export const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
