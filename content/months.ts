/** The shop takes the colour of the month. Ink text passes AA on every one (npm run contrast). */
export const months: { slug: string; colour: string }[] = [
  { slug: "ariselu", colour: "#E9B44C" }, { slug: "nolen-gur", colour: "#DBA66C" }, { slug: "byadagi-chilli", colour: "#F29A90" }, { slug: "kokum", colour: "#E3A0B8" },
  { slug: "avakaya", colour: "#F4B70A" }, { slug: "alphonso-pulp", colour: "#FFB52E" }, { slug: "gongura-pickle", colour: "#A9C77B" }, { slug: "makhana", colour: "#F0C4D2" },
  { slug: "banana-chips", colour: "#C9D25A" }, { slug: "thekua", colour: "#F59A23" }, { slug: "til-ladoo", colour: "#DCC08A" }, { slug: "gajar-halwa", colour: "#F2894B" },
];
const rest: Record<string, string> = { pootharekulu: "#C6D8B4", palkova: "#EDB58E", "lakadong-turmeric": "#9CCBB0", "mysore-pak": "#F6C863", kahwa: "#E6B3C0", "filter-coffee": "#D9BE9A", bhujia: "#F2AE5C", "mathura-peda": "#BFD0E0" };
export const tint = (slug: string) => months.find((m) => m.slug === slug)?.colour ?? rest[slug];
export const tints = [...months.map((m) => m.colour), ...Object.values(rest)];
