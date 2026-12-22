import type { Text } from "./types";

export type Festival = { key: string; name: Text; day: string; match: RegExp; moon?: boolean };

/** Dates checked against two public calendars in December 2026. Some regions keep a festival a day earlier or later. */
export const FESTIVAL_SOURCE = "https://templepedia.in/hindu-festival-calendar-2027/";

export const festivals: Festival[] = [
  { key: "sankranti", day: "2027-01-15", name: { en: "Sankranti and Pongal", te: "సంక్రాంతి", hi: "मकर संक्रांति और पोंगल" }, match: /\b(makar\s+)?san?krant?h?i\b|\bpongal\b|\blohri\b|\bbihu\b|సంక్రాంతి\S*|संक्रांति/i },
  { key: "holi", day: "2027-03-22", name: { en: "Holi", te: "హోళీ", hi: "होली" }, match: /\bholi\b|హోళీ|होली/i },
  { key: "eid", day: "2027-03-10", moon: true, name: { en: "Eid al-Fitr", te: "ఈద్", hi: "ईद" }, match: /\beid\b|\bramzan\b|ఈద్|ईद/i },
  { key: "ugadi", day: "2027-04-07", name: { en: "Ugadi and Gudi Padwa", te: "ఉగాది", hi: "उगादी और गुड़ी पड़वा" }, match: /\b(ugadi|yugadi|gudi\s*padwa)\b|ఉగాది\S*|उगादी/i },
  { key: "rakhi", day: "2027-08-17", name: { en: "Raksha Bandhan", te: "రాఖీ", hi: "रक्षाबंधन" }, match: /\b(rakhi|raksha\s*bandhan)\b|రాఖీ|राखी|रक्षाबंधन/i },
  { key: "janmashtami", day: "2027-08-25", name: { en: "Janmashtami", te: "కృష్ణాష్టమి", hi: "जन्माष्टमी" }, match: /\b(janmashtami|krishnashtami|gokulashtami)\b|కృష్ణాష్టమి|जन्माष्टमी/i },
  { key: "ganesh", day: "2027-09-04", name: { en: "Ganesh Chaturthi", te: "వినాయక చవితి", hi: "गणेश चतुर्थी" }, match: /\b(ganesh|vinayaka?)\s*(chaturthi|chavithi|chavathi)\b|వినాయక చవితి|गणेश चतुर्थी/i },
  { key: "onam", day: "2027-09-12", name: { en: "Onam", te: "ఓణం", hi: "ओणम" }, match: /\bonam\b|ఓణం|ओणम/i },
  { key: "dussehra", day: "2027-10-09", name: { en: "Dussehra", te: "దసరా", hi: "दशहरा" }, match: /\b(dussehra|dasara|dasera|vijayadashami|durga\s*puja)\b|దసరా|दशहरा/i },
  { key: "diwali", day: "2027-10-29", name: { en: "Diwali", te: "దీపావళి", hi: "दिवाली" }, match: /\b(diwali|deepavali|deepawali)\b|దీపావళి|दिवाली|दीपावली/i },
  { key: "chhath", day: "2027-11-04", name: { en: "Chhath", te: "ఛఠ్", hi: "छठ" }, match: /\bchh?ath?\s*(puja|pooja)\b|छठ/i },
];

export const nextFestivals = (today: string, count = 4) =>
  festivals.filter((f) => f.day > today).sort((a, b) => a.day.localeCompare(b.day)).slice(0, count);

/** From the same calendar. Vaishnav and Smarta dates can differ by a day. */
export const ekadashis = ["2027-01-03", "2027-01-18", "2027-02-02", "2027-02-17", "2027-03-04", "2027-03-18", "2027-04-02", "2027-04-17", "2027-05-02", "2027-05-16", "2027-06-01", "2027-06-14", "2027-06-30", "2027-07-14", "2027-07-29", "2027-08-12", "2027-08-28", "2027-09-11", "2027-09-26", "2027-10-11", "2027-10-25", "2027-11-10", "2027-11-24", "2027-12-09", "2027-12-23"];
export const nextEkadashi = (today: string) => ekadashis.find((d) => d >= today);
