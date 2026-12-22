import { describe, expect, it } from "vitest";
import { makers, makerBySlug } from "@/content/makers";
import { placeByName, places } from "@/content/places";
import { products } from "@/content/products";
import { makerSchema, productSchema } from "@/content/schema";
import { nextBatches } from "@/lib/batches";
import { arrival } from "@/lib/pincode";
import { freshness } from "@/lib/freshness";

describe("catalogue", () => {
  it.each(products)("$slug is complete", (p) => {
    productSchema.parse(p);
    expect(makerBySlug.has(p.maker)).toBe(true);
    expect(placeByName.has(p.place)).toBe(true);
    expect(p.prices).toEqual([...p.prices].sort((a, b) => a.from.localeCompare(b.from)));
  });
  it("has complete makers who each cook something", () => {
    for (const m of makers) {
      makerSchema.parse(m);
      expect(placeByName.has(m.place)).toBe(true);
      expect(products.some((p) => p.maker === m.slug)).toBe(true);
    }
  });
  it("has no repeated slugs or places", () => {
    expect(new Set(products.map((p) => p.slug)).size).toBe(products.length);
    expect(new Set(places.map((p) => p.name)).size).toBe(places.length);
  });
  it("never puts onion, garlic or roots in the wrong diet", () => {
    for (const p of products) {
      const all = p.ingredients.join(" ").toLowerCase();
      if (/onion|garlic/.test(all)) expect(p.modes).not.toContain("sattvic");
      if (/onion|garlic|carrot|potato|ginger/.test(all)) expect(p.modes).not.toContain("jain");
      if (/rice|wheat|flour|bean|coffee|tea|turmeric|sesame/.test(all)) expect(p.modes).not.toContain("vrat");
      if (/milk|ghee|khoya|honey/.test(all)) expect(p.modes).not.toContain("vegan");
      expect(all).not.toMatch(/\begg|meat|fish|prawn|chicken|gelatin/);
    }
  });
  it("lists every allergen found in the ingredients", () => {
    const rules: [RegExp, RegExp][] = [[/milk|ghee|khoya/i, /Milk/], [/sesame/i, /Sesame/], [/mustard/i, /Mustard/], [/wheat/i, /Wheat/], [/peanut|groundnut/i, /Peanut/], [/almond/i, /Almond/], [/cashew/i, /Cashew/], [/pistachio/i, /Pistachio/]];
    for (const p of products) for (const [found, need] of rules) if (found.test(p.ingredients.join())) expect(p.allergens.join(), p.slug).toMatch(need);
  });
  it("has a batch ahead for everything on any day of the year, and it lands fresh in Pune", () => {
    for (const p of products) for (const day of ["2026-12-22", "2027-02-28", "2027-06-15", "2027-10-31"]) {
      const [b] = nextBatches(p, day, 1);
      expect(b, `${p.slug} on ${day}`).toBeDefined();
      expect(freshness(b.cook, arrival(b.cook, makerBySlug.get(p.maker)!.zone, "411001"), p.shelfDays).ok, p.slug).toBe(true);
    }
  });
});
