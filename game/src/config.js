// Lantern Reach data: spots, times of day, baits, gear, and the ten fish
// species whose depth, spot, hour and bait preferences are the game's depth.

export const W = 920;
export const H = 560;
export const WATER_Y = 218;          // surface line; below it is underwater
export const DOCK_X = 150;           // fisher stands here
export const CASTS_PER_DAY = 15;

export const TIMES = [
  { id: "dawn",   name: "Dawn",        sky: ["#2b4a73", "#e88a5a", "#ffd9a0"], sun: 0.16, glow: "#ffb35c" },
  { id: "morning",name: "Morning",     sky: ["#3d7ab5", "#9fd0e8", "#eaf6ff"], sun: 0.38, glow: "#fff3c4" },
  { id: "noon",   name: "Noon",        sky: ["#2f7fc4", "#8fd4f2", "#eafcff"], sun: 0.58, glow: "#ffffff" },
  { id: "golden", name: "Golden Hour", sky: ["#4a4a8a", "#e8763f", "#ffd968"], sun: 0.80, glow: "#ff9a3d" },
  { id: "dusk",   name: "Dusk",        sky: ["#1b2348", "#7a4a7a", "#f5a83d"], sun: 0.94, glow: "#ff8a5c" },
];

export const SPOTS = [
  {
    id: "reeds", name: "Reed Shallows", depth: 0.45,
    tip: "Perch and carp cruise the warm reeds at dawn. Cast short, fish shallow.",
  },
  {
    id: "deep", name: "Lantern Deep", depth: 1.0,
    tip: "Catfish and moon koi haunt the lantern-lit drop-off. Sink the lure deep, wait for dusk.",
  },
  {
    id: "falls", name: "Mistfall Pool", depth: 0.7,
    tip: "Trout hold in the cold mist under the falls. A silver spoon flashes best here.",
  },
];

export const BAITS = [
  { id: "worm",  name: "Worm",        price: 0,  blurb: "Free forever. Everything nibbles it." },
  { id: "grub",  name: "Glow Grub",   price: 6,  blurb: "Glows in deep water. Catfish love it." },
  { id: "berry", name: "Berry Paste", price: 5,  blurb: "Sweet paste. Carp and koi cannot resist." },
  { id: "spoon", name: "Silver Spoon",price: 8,  blurb: "A flashing lure. Pike and trout strike it." },
];

// depth: 0 = just under the surface, 1 = lake bed. strength drives the fight.
export const SPECIES = [
  { id: "perch",    name: "Pebble Perch",      spots: ["reeds", "falls"], times: ["dawn", "morning", "noon"], baits: ["worm"],          depth: [0.08, 0.35], strength: 0.25, kg: [0.2, 0.9],  value: 14, rarity: "common",   body: "#7ab648", belly: "#e8f2c8", fin: "#e8763f", pattern: "bars",    size: 0.62 },
  { id: "dace",     name: "Silver Dace",       spots: ["reeds", "deep", "falls"], times: ["morning", "noon", "golden"], baits: ["worm", "spoon"], depth: [0.05, 0.3], strength: 0.2, kg: [0.15, 0.6], value: 16, rarity: "common", body: "#c8d8e2", belly: "#ffffff", fin: "#8fb4cc", pattern: "stripe", size: 0.55 },
  { id: "carp",     name: "Amber Carp",        spots: ["reeds", "deep"], times: ["dawn", "golden", "dusk"], baits: ["berry", "worm"], depth: [0.45, 0.8], strength: 0.55, kg: [1.2, 4.5], value: 18, rarity: "common", body: "#d99a3d", belly: "#ffe9a8", fin: "#a86f1e", pattern: "scales", size: 1.0 },
  { id: "bass",     name: "Sun Bass",          spots: ["reeds", "falls"], times: ["noon", "golden"], baits: ["spoon", "worm"], depth: [0.2, 0.5], strength: 0.6, kg: [0.8, 3.2], value: 24, rarity: "uncommon", body: "#4a8a5a", belly: "#f2e8b8", fin: "#2c5a3a", pattern: "stripe", size: 0.9 },
  { id: "pike",     name: "Reed Pike",         spots: ["reeds", "falls"], times: ["dawn", "dusk"], baits: ["spoon"], depth: [0.25, 0.55], strength: 0.85, kg: [1.5, 6.0], value: 30, rarity: "uncommon", body: "#5a7a3a", belly: "#e8e8c8", fin: "#3a5226", pattern: "spots", size: 1.25 },
  { id: "trout",    name: "Mist Trout",        spots: ["falls"], times: ["morning", "noon", "golden"], baits: ["spoon", "worm"], depth: [0.3, 0.65], strength: 0.7, kg: [0.6, 2.8], value: 34, rarity: "uncommon", body: "#8aa8b8", belly: "#ffe8e8", fin: "#c85a7a", pattern: "speckle", size: 0.85 },
  { id: "eel",      name: "Copper Eel",        spots: ["deep", "reeds"], times: ["dusk", "golden"], baits: ["grub", "worm"], depth: [0.7, 0.98], strength: 0.75, kg: [0.5, 2.2], value: 38, rarity: "rare", body: "#a85a2c", belly: "#e8b88a", fin: "#7a3a1a", pattern: "eel", size: 1.1 },
  { id: "catfish",  name: "Lantern Catfish",   spots: ["deep"], times: ["dusk", "golden", "dawn"], baits: ["grub"], depth: [0.65, 0.98], strength: 1.0, kg: [2.5, 9.0], value: 42, rarity: "rare", body: "#4a5a8a", belly: "#c8d4f2", fin: "#2c3a63", pattern: "whiskers", size: 1.3 },
  { id: "koi",      name: "Moon Koi",          spots: ["deep", "reeds"], times: ["dusk", "dawn"], baits: ["berry"], depth: [0.35, 0.7], strength: 0.9, kg: [1.0, 3.8], value: 80, rarity: "rare", body: "#f2f2f8", belly: "#ffffff", fin: "#e8763f", pattern: "koi", size: 1.0 },
  { id: "sturgeon", name: "Old King Sturgeon", spots: ["deep"], times: ["dusk"], baits: ["grub", "berry"], depth: [0.85, 1.0], strength: 1.45, kg: [8.0, 22.0], value: 65, rarity: "legendary", body: "#6a6a72", belly: "#d8d8de", fin: "#44444c", pattern: "armor", size: 1.7 },
];

export const GEAR = [
  { id: "rod",    name: "Longer Rod",   max: 3, prices: [40, 90, 180], blurb: "Casts farther into deep water" },
  { id: "line",   name: "Braided Line", max: 3, prices: [35, 80, 160], blurb: "Wider green tension zone" },
  { id: "reel",   name: "Swift Reel",   max: 3, prices: [45, 100, 200], blurb: "Reels fish in faster" },
  { id: "lantern",name: "Bright Lantern",max: 2, prices: [60, 140],    blurb: "Rare fish bite more at dusk" },
];

export const ORDER_POOL = [
  { species: "carp", count: 2, bonus: 45, from: "Mira the baker" },
  { species: "perch", count: 3, bonus: 35, from: "Old Tam" },
  { species: "trout", count: 2, bonus: 70, from: "the Mistfall inn" },
  { species: "catfish", count: 1, bonus: 90, from: "Lantern keeper Jo" },
  { species: "pike", count: 1, bonus: 65, from: "Reed warden Sef" },
  { species: "koi", count: 1, bonus: 150, from: "a quiet collector" },
  { species: "bass", count: 2, bonus: 55, from: "Sun Bass derby" },
  { species: "dace", count: 4, bonus: 40, from: "the bait shop" },
];

export function speciesById(id) { return SPECIES.find((s) => s.id === id); }
export function timeIndexForCasts(castsUsed) {
  return Math.min(TIMES.length - 1, Math.floor(castsUsed / 3));
}
