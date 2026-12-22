import { describe, expect, it } from "vitest";
import { bySlug } from "@/content/products";
import { BOOK_AHEAD, canBook, nextBatches, seasonRuns, status } from "@/lib/batches";
import { addDays, daysBetween, todayIST, weekday } from "@/lib/dates";
import { freshness } from "@/lib/freshness";
import { arrival, circle, deliveryFee, transitDays, validPin } from "@/lib/pincode";
import { priceDrop, priceOn } from "@/lib/price";

const avakaya = bySlug.get("avakaya")!, halwa = bySlug.get("gajar-halwa")!, bhujia = bySlug.get("bhujia")!;

describe("dates", () => {
  it("uses the Indian day, not the server's", () => {
    expect(todayIST(Date.parse("2026-12-31T18:29:00Z"))).toBe("2026-12-31");
    expect(todayIST(Date.parse("2026-12-31T18:31:00Z"))).toBe("2027-01-01");
  });
  it("counts across a year end", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(daysBetween("2026-12-30", "2027-01-02")).toBe(3);
  });
});

describe("batches", () => {
  it("only cooks in season, on the kitchen's day", () => {
    for (const b of nextBatches(avakaya, "2026-12-22", 6)) {
      expect(["05", "06"]).toContain(b.cook.slice(5, 7));
      expect(weekday(b.cook)).toBe(avakaya.batch.weekday);
    }
  });
  it("gives the same dates whichever day you ask", () => {
    const later = nextBatches(bySlug.get("kahwa")!, "2026-12-25", 4).map((b) => b.cook);
    expect(nextBatches(bySlug.get("kahwa")!, "2026-12-22", 6).map((b) => b.cook)).toEqual(expect.arrayContaining(later.slice(0, 3)));
  });
  it("takes a queue, not an order, for far-off batches", () => {
    const [b] = nextBatches(avakaya, "2026-12-22", 1);
    expect(daysBetween("2026-12-22", b.cook)).toBeGreaterThan(BOOK_AHEAD);
    expect(status(b, undefined, "2026-12-22")).toBe("waiting");
  });
  it("closes a batch on cooking day and when it is full", () => {
    const [b] = nextBatches(halwa, "2026-12-22", 1);
    expect(canBook(b, b.cook)).toBe(false);
    expect(status(b, { left: 0, closed: false }, "2026-12-22")).toBe("full");
    expect(status(b, { left: 30, closed: true }, "2026-12-22")).toBe("full");
    expect(status(b, { left: 3, closed: false }, "2026-12-22")).toBe("few");
    expect(status(b, undefined, "2026-12-22")).toBe("open");
  });
  it("wraps a winter season round the new year", () => {
    expect(seasonRuns([12, 1, 2])).toEqual([[12, 2]]);
    expect(seasonRuns([1, 2, 3, 12])).toEqual([[12, 3]]);
    expect(seasonRuns([4, 5, 6])).toEqual([[4, 6]]);
    expect(seasonRuns([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])).toEqual([[1, 12]]);
  });
});

describe("delivery", () => {
  it("knows real pincodes", () => {
    expect(circle("500081")).toBe("Telangana");
    expect(circle("403001")).toBe("Goa");
    expect(circle("744101")).toBe("Andaman and Nicobar Islands");
    expect(circle("248001")).toBe("Uttarakhand");
    for (const bad of ["000000", "12345", "5000811", "abcdef", "900001", "290001"]) expect(validPin(bad), bad).toBe(false);
  });
  it("takes longer the further it goes", () => {
    expect(transitDays("53", "533001")).toBe(2);
    expect(transitDays("53", "500081")).toBe(3);
    expect(transitDays("53", "411001")).toBe(4);
    expect(transitDays("53", "190001")).toBe(6);
    expect(transitDays("19", "793001")).toBe(7);
  });
  it("never promises a Sunday", () => {
    for (let i = 0; i < 14; i++) expect(weekday(arrival(addDays("2027-01-01", i), "62", "110001"))).not.toBe(0);
  });
  it("is free over 1,500 rupees", () => {
    expect(deliveryFee("53", "411001", 1499)).toBe(80);
    expect(deliveryFee("53", "411001", 1500)).toBe(0);
  });
});

describe("freshness", () => {
  it("blocks food that would land with under 30% of its life", () => {
    expect(freshness("2027-01-04", "2027-01-11", 10)).toMatchObject({ daysLeft: 3, ok: true });
    expect(freshness("2027-01-04", "2027-01-12", 10)).toMatchObject({ daysLeft: 2, ok: false });
  });
  it("stops palkova going to Shillong", () => {
    const [b] = nextBatches(bySlug.get("palkova")!, "2026-12-22", 1);
    expect(freshness(b.cook, arrival(b.cook, "62", "744101"), 10).ok).toBe(false);
  });
});

describe("price", () => {
  it("uses the price for the day", () => {
    expect(priceOn(bhujia, "2026-12-09")).toBe(250);
    expect(priceOn(bhujia, "2026-12-10")).toBe(220);
  });
  it("shows the lowest price of the 30 days before a drop", () => {
    expect(priceDrop(bhujia, "2026-12-22")).toEqual({ now: 220, lowestBefore: 250 });
    expect(priceDrop({ prices: [{ from: "2026-10-01", inr: 200 }, { from: "2026-11-28", inr: 260 }, { from: "2026-12-10", inr: 220 }] }, "2026-12-22")).toBeNull();
    expect(priceDrop(bhujia, "2027-02-01")).toBeNull();
  });
});
