export type Shelf = { slug: string; title: string; by: string; why: string; items: { slug: string; note: string }[] };

/** Written by the house. Guest curators get the same page once there are guests. */
export const shelves: Shelf[] = [
  { slug: "first-winter-away", title: "First winter away from home", by: "The house shelf", why: "For someone in a hostel or a first flat, with one pan and no fridge to speak of.", items: [{ slug: "til-ladoo", note: "Survives a backpack." }, { slug: "bhujia", note: "Turns plain poha into dinner." }, { slug: "nolen-gur", note: "Two spoons on a hot roti fixes most evenings." }, { slug: "filter-coffee", note: "Needs only hot milk and patience." }] },
  { slug: "after-the-aarti", title: "After the aarti", by: "The house shelf", why: "Everything here is made without onion or garlic and can be offered first.", items: [{ slug: "mathura-peda", note: "The first plate already went to a temple." }, { slug: "makhana", note: "Fine on Ekadashi. Rock salt, not sea salt." }, { slug: "palkova", note: "Order it for the day itself. It lasts ten days." }, { slug: "ariselu", note: "For Sankranti morning." }] },
  { slug: "more-red-than-hot", title: "More red than hot", by: "The house shelf", why: "Colour, sourness and smoke for people who are tired of chilli for its own sake.", items: [{ slug: "byadagi-chilli", note: "Deep red, gentle heat." }, { slug: "kokum", note: "Sour without the brown of tamarind." }, { slug: "lakadong-turmeric", note: "Use half of what you normally do." }, { slug: "kahwa", note: "To finish." }] },
];
export const shelfBySlug = new Map(shelves.map((s) => [s.slug, s]));
