import { addDays, weekday, type Day } from "./dates";

/** First two digits of a pincode and the state or circle they belong to. */
const circles: [number, number, string][] = [
  [11, 11, "Delhi"], [12, 13, "Haryana"], [14, 15, "Punjab"], [16, 16, "Chandigarh"], [17, 17, "Himachal Pradesh"], [18, 19, "Jammu, Kashmir and Ladakh"],
  [20, 28, "Uttar Pradesh"], [30, 34, "Rajasthan"], [36, 39, "Gujarat"], [40, 44, "Maharashtra"], [45, 48, "Madhya Pradesh"], [49, 49, "Chhattisgarh"],
  [50, 50, "Telangana"], [51, 53, "Andhra Pradesh"], [56, 59, "Karnataka"], [60, 66, "Tamil Nadu"], [67, 69, "Kerala"],
  [70, 74, "West Bengal"], [75, 77, "Odisha"], [78, 78, "Assam"], [79, 79, "North-East"], [80, 85, "Bihar and Jharkhand"],
];
const FAR = new Set([18, 19, 78, 79]);
const ISLANDS = /^(744|682555)/;

export function circle(pin: string): string | null {
  if (!/^[1-8]\d{5}$/.test(pin)) return null;
  if (pin.startsWith("744")) return "Andaman and Nicobar Islands";
  if (pin === "682555") return "Lakshadweep";
  if (/^403/.test(pin)) return "Goa";
  if (/^(248|249|263)/.test(pin)) return "Uttarakhand";
  const z = Number(pin.slice(0, 2));
  return circles.find(([a, b]) => z >= a && z <= b)?.[2] ?? null;
}
export const validPin = (pin: string) => circle(pin) !== null;

/** Days on the road from a maker's zone to a pincode. A planning rule, not a courier quote. */
export function transitDays(fromZone: string, pin: string): number {
  const from = Number(fromZone), to = Number(pin.slice(0, 2));
  if (ISLANDS.test(pin)) return 8;
  if (from === to) return 2;
  const far = Number(FAR.has(from)) + Number(FAR.has(to));
  if (far) return 5 + far;
  return Math.floor(from / 10) === Math.floor(to / 10) ? 3 : 4;
}

/** Packed the day after cooking. Couriers rest on Sunday. */
export function arrival(cook: Day, fromZone: string, pin: string): Day {
  const d = addDays(cook, 1 + transitDays(fromZone, pin));
  return weekday(d) === 0 ? addDays(d, 1) : d;
}

export function deliveryFee(fromZone: string, pin: string, itemsTotal: number): number {
  if (itemsTotal >= 1500) return 0;
  const t = transitDays(fromZone, pin);
  return t <= 2 ? 50 : t <= 4 ? 80 : 140;
}
