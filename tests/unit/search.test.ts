import { describe, expect, it } from "vitest";
import { find } from "@/lib/search";
import { fold, understand } from "@/lib/understand";

const day = "2026-12-22";
const first = (q: string) => find(q, day).hits[0]?.slug;

describe("spellings", () => {
  it.each([
    ["avakaya", "avakaya"], ["aavakaya", "avakaya"], ["avakkaya", "avakaya"], ["ఆవకాయ", "avakaya"], ["mango pickle", "avakaya"], ["aam ka achaar", "avakaya"], ["आम का अचार", "avakaya"],
    ["gajar ka halwa", "gajar-halwa"], ["gajar halva", "gajar-halwa"], ["गाजर का हलवा", "gajar-halwa"], ["laddoo", "til-ladoo"], ["til laddu", "til-ladoo"], ["నువ్వుల ఉండలు", "til-ladoo"],
    ["putharekulu", "pootharekulu"], ["పూతరేకులు", "pootharekulu"], ["makana", "makhana"], ["phool makhana", "makhana"], ["bhujiya", "bhujia"], ["haldi", "lakadong-turmeric"], ["pasupu", "lakadong-turmeric"],
    ["kaapi", "filter-coffee"], ["degree coffee", "filter-coffee"], ["bedgi mirchi", "byadagi-chilli"], ["khajoor gud", "nolen-gur"], ["hapus", "alphonso-pulp"], ["arisalu", "ariselu"], ["mysorepak", "mysore-pak"], ["பால்கோவா", "palkova"], ["thekwa", "thekua"],
  ])("%s finds %s", (q, slug) => expect(first(q)).toBe(slug));
  it("folds the usual vowel and h games", () => {
    expect(fold("Laddoo")).toBe(fold("ladu"));
    expect(fold("achaar")).toBe(fold("achar"));
  });
});

describe("whole sentences", () => {
  it("reads the example on the home page", () => {
    const w = understand("Avakaya like home, less spicy, to Pune", day);
    expect(w).toMatchObject({ maxHeat: 2, pin: "411001" });
    expect(w.terms).toEqual(["Avakaya"]);
  });
  it("reads Hinglish with a budget, a festival and a diet", () => {
    const { wish, hits } = find("Mummy ke liye Sankranti pe kuch bhejna hai. No onion garlic. Under ₹500", day);
    expect(wish).toMatchObject({ gift: true, festival: "sankranti", modes: ["sattvic"], max: 500, terms: [] });
    expect(hits.length).toBeGreaterThan(4);
    expect(hits.every((p) => p.modes.includes("sattvic"))).toBe(true);
  });
  it("reads budgets the way people write them", () => {
    for (const q of ["sweets under 400", "400 se kam mithai", "₹400 sweets", "400 లోపు తీపి", "400 से कम मिठाई", "400 lopu teepi"]) expect(understand(q, day).max, q).toBe(400);
  });
  it("does not take a pincode for a budget", () => {
    const w = understand("pickle to 500081", day);
    expect(w.pin).toBe("500081");
    expect(w.max).toBeUndefined();
  });
  it("leaves out what someone is allergic to", () => {
    const { wish, hits } = find("sweets, allergic to peanuts and sesame", day);
    expect(wish.avoid).toEqual(["Peanut", "Sesame"]);
    expect(hits.map((p) => p.slug)).not.toContain("til-ladoo");
    expect(hits.every((p) => p.kind === "sweet")).toBe(true);
    expect(understand("no nuts please", day).avoid).toEqual(["Peanut", "Almond", "Cashew", "Pistachio"]);
  });
  it("hears a food to leave out however it is said", () => {
    for (const q of ["kuch garam peene ko chahiye bina doodh ke", "बिना दूध की मिठाई", "sweets, no milk"]) expect(understand(q, day).modes, q).toContain("vegan");
    for (const q of ["cannot have dairy and wants a hot beverage", "she can't eat milk", "can’t have milk", "lactose intolerant", "doodh nahi", "doodh se allergy hai", "పాలు వద్దు"]) expect(understand(q, day).avoid, q).toContain("Milk");
    for (const q of ["my nani is fasting and hates sesame", "sesame allergy", "sesame-free sweets", "बिना तिल", "నువ్వులు లేకుండా"]) expect(understand(q, day).avoid, q).toContain("Sesame");
    expect(understand("cannot have dairy and wants a hot beverage", day).kind).toBe("drink");
    expect(understand("doodh peda", day).avoid).toEqual([]);
    expect(understand("kaju free delivery", day).avoid).toEqual([]);
    expect(find("kuch garam peene ko chahiye bina doodh ke", day).hits.every((p) => !p.allergens.some((a) => a.startsWith("Milk")))).toBe(true);
  });
  it("offers drinks for any word that means a drink", () => {
    for (const q of ["kuch garam peene ko chahiye bina doodh ke", "a gift for someone who cannot have dairy and wants a hot beverage"]) {
      const top = find(q, day).hits[0];
      expect(top.kind, q).toBe("drink");
      expect(top.allergens.some((a) => a.startsWith("Milk")), q).toBe(false);
    }
  });
  it("knows a fast from the word fast, and from Ekadashi", () => {
    expect(find("something for ekadashi", day).hits.every((p) => p.modes.includes("vrat"))).toBe(true);
    expect(understand("ఉపవాసం", day).modes).toEqual(["vrat"]);
  });
  it("says when it is guessing", () => {
    expect(find("sushi", day).loose).toBe(true);
    expect(find("makhana", day).loose).toBe(false);
  });
  it("survives junk", () => {
    for (const q of ["", "   ", "🙂🙂", "<script>alert(1)</script>", "a".repeat(5000), "((((", "₹"]) expect(() => find(q, day)).not.toThrow();
  });
});
