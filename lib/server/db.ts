import "server-only";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { revalidateTag, unstable_cache } from "next/cache";
import type { Stock } from "../batches";

let client: NeonQueryFunction<false, false> | undefined;
export function sql() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return (client ??= neon(url));
}

const readLots = unstable_cache(
  async () => {
    const rows = await sql()`select id, capacity - taken as left, closed from lots where day > now() - interval '2 days'`;
    return Object.fromEntries(rows.map((r) => [r.id, { left: r.left, closed: r.closed }])) as Record<string, Stock>;
  },
  ["lots"],
  { tags: ["lots"], revalidate: 60 },
);

/** Jars left per batch. Pages still render if the database is away; the final check happens when the order is placed. */
export async function stock(): Promise<Record<string, Stock>> {
  try {
    return await readLots();
  } catch (error) {
    console.error("stock unavailable", error);
    return {};
  }
}
export const stockChanged = () => revalidateTag("lots", { expire: 0 });

export async function allow(key: string, max: number, seconds: number): Promise<boolean> {
  const [row] = await sql()`select allow(${key}, ${max}, ${seconds}) as ok`;
  return row.ok;
}
