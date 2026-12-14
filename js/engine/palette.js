// Flat palette, glyph ramp and per page themes. No gradients: every color is a solid value.

export const HEX = {
  blue: "#4166F5",
  offwhite: "#F2EFE9",
  gold: "#F5B041",
  charcoal: "#0A0A0A"
};

// Base color indices stored in the grid.
export const OFF = 0;
export const GOLD = 1;
export const BLUE = 2;
export const CHAR = 3;
export const BASE_HEX = [HEX.offwhite, HEX.gold, HEX.blue, HEX.charcoal];

// Alpha levels used for ambient dots and soft effects. Level 0 is fully opaque.
export const ALPHAS = [1, 0.55, 0.3, 0.17, 0.09];
export const LEVELS = ALPHAS.length;
export const code = (base, level = 0) => base * LEVELS + level;
export const baseOf = (c) => (c / LEVELS) | 0;
export const levelOf = (c) => c % LEVELS;

// Density ramp, densest first, ordered by measured ink coverage of JetBrains Mono Bold.
// Index into GLYPHS = ramp position + 1 (0 is the empty cell).
export const RAMP = "@0&%#1/*=+:-.";
export const SCRAMBLE = "0123456789/\\|<>[]{}()~^!?;&$ABCDEFXYZ";
export const GLYPHS = [" "];
for (const c of RAMP) GLYPHS.push(c);
for (const c of SCRAMBLE) if (!GLYPHS.includes(c)) GLYPHS.push(c);
export const RAMP_FIRST = 1;
export const RAMP_LAST = RAMP.length;
export const SCRAMBLE_FIRST = RAMP_LAST + 1;
export const DOT = GLYPHS.indexOf(".");

// Glyphs used by the random terminal noise.
export const HACKER = [..."01#%@/*="].map((c) => GLYPHS.indexOf(c));

// Tone tiers, densest first. Glyphs inside a tier have similar measured ink (JetBrains Mono Bold),
// so choosing among them per cell varies the texture without changing the tone.
const TIERS = ["@0&", "%#1", "/*", "=+", ":-", "."].map((tier) => [...tier].map((c) => GLYPHS.indexOf(c)));

// density 0..1 -> glyph index. key is a stable per cell number: it picks the glyph inside the tier
// and nudges the density slightly so tier edges do not form hard contour lines.
export function glyphForDensity(d, key = 0) {
  const nudge = ((hash(key * 2 + 1) % 1000) / 1000 - 0.5) * 0.07;
  const t = Math.min(1, Math.max(0, d + nudge));
  const tier = TIERS[Math.round((1 - t) * (TIERS.length - 1))];
  return tier[hash(key) % tier.length];
}

// Per page flat theme: background, accent used by cursor spotlight and shockwaves.
// chroma is the pair of colors used by the chromatic glitch flash (main, ghost).
export const THEMES = {
  home: { bg: HEX.blue, accent: GOLD, chroma: [GOLD, OFF] },
  about: { bg: HEX.charcoal, accent: BLUE, chroma: [BLUE, GOLD] },
  credential: { bg: HEX.charcoal, accent: BLUE, chroma: [BLUE, GOLD] },
  works: { bg: HEX.charcoal, accent: BLUE, chroma: [BLUE, GOLD] },
  contact: { bg: HEX.charcoal, accent: BLUE, chroma: [BLUE, GOLD] }
};

// Cheap integer hash used for ambient noise and scramble choices.
export function hash(n) {
  n = (n ^ 61) ^ (n >>> 16);
  n = Math.imul(n, 9);
  n ^= n >>> 4;
  n = Math.imul(n, 0x27d4eb2d);
  n ^= n >>> 15;
  return n >>> 0;
}
