// Lanternfin Cove — the cove's inhabitants, spots, gear and clock.
// Everything the simulation needs to know about the world lives here so
// the rules in main.js stay readable.

export const W = 1280;
export const H = 720;
export const WATER_Y = 452;          // where sky hands over to water
export const DOCK_X = 268;           // fisher stands at the end of the dock
export const DAY_CASTS = 16;         // casts before the lanterns come on
export const DAY_GOAL = 650;         // coins of fish the inn wants per day

// Five moods of light. Each cast nudges the clock forward; species bite
// differently as the day turns, so when you fish matters as much as where.
export const PHASES = [
  { id: "dawn",  label: "Dawn",      sky: ["#2c3e63", "#c96f4a", "#f2b879"], sun: "#ffd9a0", sunY: 392, water: ["#2e6f8e", "#123a52"], glow: 0.25 },
  { id: "morn",  label: "Morning",   sky: ["#5fb6dd", "#a8ddf0", "#e8f7ee"], sun: "#fff3c4", sunY: 150, water: ["#3d9db8", "#16607e"], glow: 0.0 },
  { id: "noon",  label: "Midday",    sky: ["#3f9fd8", "#8fd0ee", "#dff4f2"], sun: "#ffffff", sunY: 92,  water: ["#35a7c4", "#0f5a7c"], glow: 0.0 },
  { id: "dusk",  label: "Dusk",      sky: ["#3a3566", "#b8546e", "#f49b5f"], sun: "#ffb37a", sunY: 404, water: ["#35648c", "#16324e"], glow: 0.45 },
  { id: "night", label: "Lantern night", sky: ["#0a1430", "#16264e", "#274068"], sun: "#e8eefc", sunY: 120, water: ["#1d4468", "#0a2138"], glow: 1.0 },
];

// Three places to stand. Depth changes the cast landing zone, the fish
// that cruise there, and how hard they fight once hooked.
export const SPOTS = [
  { id: "reeds", name: "Reed Shallows", blurb: "Warm, weedy, forgiving.", depth: 0.32, fight: 0.8 },
  { id: "pier",  name: "Old Pier",      blurb: "Pilings hide ambush hunters.", depth: 0.58, fight: 1.0 },
  { id: "deep",  name: "Deep Channel",  blurb: "Cold water, heavy shadows.", depth: 0.86, fight: 1.25 },
];

// Ten original species. weight in kg, value in coins per kg, fight is how
// violently they run, spots/phases are bite weights (missing = rare stray).
export const SPECIES = [
  { id: "minnow", name: "Reed Minnow",   rarity: "Common",    kg: [0.08, 0.3],  perKg: 26,  fight: 0.35, body: "#b9c9a8", belly: "#eef3dd", fin: "#8fa87c", pattern: "stripe",
    spots: { reeds: 10, pier: 4, deep: 1 }, phases: { dawn: 6, morn: 8, noon: 8, dusk: 6, night: 2 } },
  { id: "perch",  name: "Sunperch",      rarity: "Common",    kg: [0.3, 1.1],   perKg: 42,  fight: 0.55, body: "#e8a13c", belly: "#fbe3ae", fin: "#c96f2a", pattern: "bars",
    spots: { reeds: 8, pier: 7, deep: 2 }, phases: { dawn: 7, morn: 9, noon: 9, dusk: 7, night: 1 } },
  { id: "dace",   name: "Copper Dace",   rarity: "Common",    kg: [0.4, 1.6],   perKg: 48,  fight: 0.7,  body: "#c97b4a", belly: "#f3d3ae", fin: "#9c5527", pattern: "scales",
    spots: { reeds: 5, pier: 8, deep: 4 }, phases: { dawn: 8, morn: 7, noon: 5, dusk: 8, night: 3 } },
  { id: "mudcat", name: "Whisker Mudcat", rarity: "Uncommon", kg: [1.2, 4.5],   perKg: 55,  fight: 0.95, body: "#5d6b73", belly: "#c8cfc9", fin: "#43525a", pattern: "whiskers",
    spots: { reeds: 4, pier: 6, deep: 6 }, phases: { dawn: 5, morn: 3, noon: 2, dusk: 8, night: 9 } },
  { id: "eel",    name: "Glass Eel",     rarity: "Uncommon",  kg: [0.5, 1.8],   perKg: 96,  fight: 0.85, body: "#9fd8cf", belly: "#e6fbf4", fin: "#6fb3a6", pattern: "eel",
    spots: { reeds: 3, pier: 5, deep: 5 }, phases: { dawn: 4, morn: 2, noon: 1, dusk: 7, night: 10 } },
  { id: "pike",   name: "Lantern Pike",  rarity: "Rare",      kg: [1.8, 6.5],   perKg: 88,  fight: 1.35, body: "#4e7d5a", belly: "#d9e8c8", fin: "#33573e", pattern: "spots",
    spots: { reeds: 1, pier: 7, deep: 5 }, phases: { dawn: 9, morn: 5, noon: 3, dusk: 9, night: 4 } },
  { id: "trout",  name: "Moon Trout",    rarity: "Rare",      kg: [0.9, 3.2],   perKg: 130, fight: 1.15, body: "#7d8fc9", belly: "#e3e9fb", fin: "#55679f", pattern: "moonspots",
    spots: { reeds: 1, pier: 3, deep: 8 }, phases: { dawn: 6, morn: 3, noon: 2, dusk: 7, night: 10 } },
  { id: "koi",    name: "Ember Koi",     rarity: "Rare",      kg: [1.0, 3.8],   perKg: 165, fight: 1.0,  body: "#e4572e", belly: "#ffd9b0", fin: "#b93a1c", pattern: "patches",
    spots: { reeds: 6, pier: 2, deep: 1 }, phases: { dawn: 10, morn: 5, noon: 4, dusk: 10, night: 2 } },
  { id: "sturgeon", name: "Bell Sturgeon", rarity: "Epic",    kg: [6, 18],      perKg: 120, fight: 1.7,  body: "#6b7f8e", belly: "#d5dde2", fin: "#475966", pattern: "plates",
    spots: { reeds: 0, pier: 2, deep: 6 }, phases: { dawn: 5, morn: 4, noon: 4, dusk: 6, night: 7 } },
  { id: "aurelia", name: "Aurelia, the Gilded One", rarity: "Legendary", kg: [4, 9], perKg: 420, fight: 1.9, body: "#f2c14e", belly: "#fff0c0", fin: "#d99a26", pattern: "crown",
    spots: { reeds: 0, pier: 1, deep: 2 }, phases: { dawn: 3, morn: 1, noon: 1, dusk: 4, night: 6 } },
];

export const RARITY_COLOR = {
  Common: "#cfe3d8", Uncommon: "#8fd8a8", Rare: "#7db8f0", Epic: "#c99bf0", Legendary: "#ffd75e",
};

// Shop stock. Rods forgive tension, bait tilts the table toward rarer
// fish and quicker bites, line survives a longer red-zone mistake.
export const RODS = [
  { name: "Bamboo Rod",     price: 0,   forgive: 1.0,  blurb: "Grandmother's spare." },
  { name: "Cedar Rod",      price: 220, forgive: 1.3,  blurb: "Flexes instead of snapping." },
  { name: "Lanternwood Rod", price: 560, forgive: 1.65, blurb: "Glows faintly at dusk." },
];
export const BAITS = [
  { name: "Bread Crumb",   price: 0,   luck: 1.0, bite: 1.0,  blurb: "Honest, humble." },
  { name: "Glow Grub",     price: 160, luck: 1.7, bite: 1.25, blurb: "Wriggles with its own light." },
  { name: "Moon Moth",     price: 420, luck: 2.6, bite: 1.5,  blurb: "Rare fish cannot look away." },
];
export const LINES = [
  { name: "Twine Line",    price: 0,   hold: 1.0, blurb: "Pray a little." },
  { name: "Braided Line",  price: 180, hold: 1.6, blurb: "Holds through a surge." },
  { name: "Silksteel Line", price: 480, hold: 2.4, blurb: "Sings, never screams." },
];

// Deterministic little RNG so ?seed= screenshots render the same cove.
export function makeRng(seed) {
  let s = (seed >>> 0) || 123456789;
  return function next() {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export function pickSpecies(rng, spotId, phaseId, luck) {
  let total = 0;
  const weights = SPECIES.map((sp) => {
    const base = (sp.spots[spotId] ?? 0.4) * (sp.phases[phaseId] ?? 1);
    const rareBoost = sp.rarity === "Common" ? 1 : Math.pow(luck, sp.rarity === "Legendary" ? 1.6 : 1);
    const w = base * rareBoost;
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}
