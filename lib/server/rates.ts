import "server-only";
import { z } from "zod";

const shape = z.object({ date: z.string(), rates: z.record(z.string(), z.number().positive()) });
export type Rates = z.infer<typeof shape>;

/** European Central Bank reference rates through frankfurter.dev, once a day. No rate means no estimate is shown. */
export async function rates(): Promise<Rates | null> {
  try {
    const res = await fetch("https://api.frankfurter.dev/v1/latest?base=INR&symbols=USD,GBP,EUR,CAD,AUD,SGD", { next: { revalidate: 86_400 }, signal: AbortSignal.timeout(4000) });
    if (!res.ok) throw new Error(`rates answered ${res.status}`);
    return shape.parse(await res.json());
  } catch (error) {
    console.error("no exchange rates", error);
    return null;
  }
}
