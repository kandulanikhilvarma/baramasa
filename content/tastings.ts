/** Sample events. Dates roll forward on their own, like batches do. */
export type Tasting = { slug: string; title: string; town: string; pin: string; host: string; weekday: number; everyWeeks: number; seats: number; price: number; hours: string; what: string; taste: string[] };

export const tastings: Tasting[] = [
  { slug: "pickle-day", title: "Cut, salt, jar: a pickle day", town: "Hyderabad", pin: "500034", host: "guntur-karam-kitchen", weekday: 0, everyWeeks: 3, seats: 12, price: 1200, hours: "10 am to 1 pm", what: "Bring clothes you can stain. You cut, dry and mix a one-kilo batch, then take your jar home and leave it alone for three days.", taste: ["avakaya", "gongura-pickle"] },
  { slug: "six-jaggeries", title: "Six jaggeries and black tea", town: "Kolkata", pin: "700029", host: "khejur-ghar", weekday: 6, everyWeeks: 2, seats: 16, price: 650, hours: "4 pm to 5.30 pm", what: "Date palm, palmyra and cane, tasted from lightest to darkest, with the maker on a call from Nadia.", taste: ["nolen-gur"] },
  { slug: "coffee-by-ear", title: "Filter coffee by ear", town: "Chennai", pin: "600004", host: "kaveri-kaapi", weekday: 0, everyWeeks: 2, seats: 10, price: 500, hours: "7.30 am to 9 am", what: "Three roasts, two grinds, one brass filter each. You learn to hear when the decoction is done.", taste: ["filter-coffee", "mysore-pak"] },
];
export const tastingBySlug = new Map(tastings.map((t) => [t.slug, t]));
