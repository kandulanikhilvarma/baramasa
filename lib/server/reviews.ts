import "server-only";
import { unstable_cache } from "next/cache";
import { sql } from "./db";

export type Review = { id: string; name: string; stars: number; body: string };
const read = unstable_cache(
  async (product: string) => (await sql()`select id::text, name, stars, body from reviews where product = ${product} and state = 'shown' order by id desc limit 9`) as Review[],
  ["reviews"], { tags: ["reviews"], revalidate: 3600 },
);
export async function shownReviews(product: string): Promise<Review[]> {
  try {
    return await read(product);
  } catch (error) {
    console.error("reviews unavailable", error);
    return [];
  }
}
