// The film as data. The voice, the pictures, the captions and the transcript on the site all read this.
// 80 beats a minute, and every scene lasts a whole number of beats, so each cut lands on one.
export const BEAT = 0.75, RATE = 30, SIZE = [1920, 1080];

/** `at` is seconds into the scene. `say` is a spelling for the voice only, where the written word would be read wrong. */
export const SCENES = [
  { id: "jar", seconds: 3, lines: [{ at: 0.25, text: "This shop won't sell you this." }] },
  { id: "refuse", seconds: 6, lines: [{ at: 0.1, text: "It's carrot halwa. It keeps twelve days, and it would reach the Andamans with three left.", say: "It's carrot hulwa. It keeps twelve days, and it would reach the Andamans with three left." }] },
  { id: "no", seconds: 3, lines: [{ at: 1.2, text: "So it says no." }] },
  { id: "name", seconds: 5.25, lines: [{ at: 0.3, text: "This is Baramasa. Food from small Indian kitchens, in its month.", say: "This is Bahra-mahsa. Food from small Indian kitchens, in its month." }] },
  { id: "months", seconds: 6, lines: [{ at: 0.6, text: "Twelve months. Twelve reasons to wait." }] },
  { id: "ask", seconds: 7.5, lines: [{ at: 0.4, text: "Ask the way you'd ask a cousin." }, { at: 4, text: "In English, Telugu or Hindi.", say: "In English, Teloogoo, or Hindi." }] },
  { id: "order", seconds: 7.5, lines: [{ at: 0.3, text: "Order before the cooking day." }, { at: 2.6, text: "You see when it's cooked, when it lands, and how many days are left." }] },
  { id: "map", seconds: 4.5, lines: [{ at: 0.6, text: "Pick a town, and see what it cooks." }] },
  { id: "gift", seconds: 5.25, lines: [{ at: 0.4, text: "Send it to your mother, with a card in her language, and no price." }] },
  { id: "proof", seconds: 6, lines: [{ at: 0.3, text: "Twelve buyers, five jars, all at once. In our test, exactly five were sold." }] },
  { id: "close", seconds: 5.25, lines: [{ at: 0.4, text: "Food has a month. Come and see what's in this one." }] },
];

let start = 0;
/** The scenes with the second each one starts at. */
export const PLACED = SCENES.map((s) => ({ ...s, start: (start += s.seconds) - s.seconds }));
export const SECONDS = start;

/** Seconds into the scene when things happen. The pictures and the sounds both read these, so a tap is heard when it is seen. */
export const CUES = {
  refuse: { type: 0.5, step: 0.2, save: 2.1, drain: 2.75, drop: 0.17 },
  no: { fall: 0.35, land: 0.65 },
  name: { open: 0.1, jars: 0.95, each: 0.06 },
  months: { each: 0.375, all: 4.5 },
  ask: { type: 0.45, step: 0.08, go: 2.3, chat: 3.6, send: 4.35 },
  order: { fresh: 2.7, fill: 3.5 },
  map: { each: 0.375, stop: 2.625 },
  gift: { flip: 1.6, price: 2.75 },
  proof: { ask: 0.35, go: 1.5, sold: 3.3 },
  close: { address: 1.5 },
};

/** January to December: the food in the jar, the colour its month wears on the site, and what the maker calls it. */
export const MONTHS = [
  ["January", "Ariselu", "#E9B44C"], ["February", "Nolen gur", "#DBA66C"], ["March", "Byadagi chilli", "#F29A90"], ["April", "Kokum", "#E3A0B8"],
  ["May", "Avakaya", "#F4B70A"], ["June", "Alphonso pulp", "#FFB52E"], ["July", "Gongura pickle", "#A9C77B"], ["August", "Makhana", "#F0C4D2"],
  ["September", "Banana chips", "#C9D25A"], ["October", "Thekua", "#F59A23"], ["November", "Til ladoo", "#DCC08A"], ["December", "Gajar halwa", "#F2894B"],
];
