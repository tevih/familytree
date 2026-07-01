// Global palette + tunables for the MyHeritage family-tree explorer.
// Palette echoes jekyll-admin's accents (#ffcc00 / #ff9900) over deep space.

export const COLORS = {
  space: 0x05060d, // near-black background
  fog: 0x05060d,
  amber: 0xffcc00, // primary accent (jekyll orange)
  ember: 0xff9900, // secondary accent
  rose: 0xeb2659, // relation / spouse links
  teal: 0x4fd1c5, // parent links
  star: 0xdfe6ff,
  ring: 0xffd9a0, // portrait ring
  edge: 0x7ea6ff, // default edge glow
};

// CSS color strings (for canvas textures + HTML overlay)
export const CSS = {
  amber: '#ffcc00',
  ember: '#ff9900',
  rose: '#eb2659',
  teal: '#4fd1c5',
  ring: '#ffd9a0',
  ink: '#05060d',
  paper: '#f3ece0',
};

export const CONFIG = {
  // rendering — restrained by default; ?fx=bloom re-enables a faint glow
  bloom: false,
  bloomStrength: 0.28,
  bloomRadius: 0.4,
  bloomThreshold: 0.9,

  // layout — roomy, since a full family is ~35 people across many branches
  shellRadius: 34, // radius of the first generation shell
  shellStep: 30, // added radius per generation
  zJitter: 8, // depth jitter for organic feel

  // "Align" (whole-tree) layout — flat generational rows
  alignColStep: 20, // horizontal spacing between people in a row
  alignRowStep: 30, // vertical spacing between generations

  // nodes (photographs)
  nodeScale: 11, // print width in world units
  maxTextureLoads: 4, // concurrency cap for lazy photo loads

  // camera
  flyDuration: 1200, // ms for fly-to transitions
  standoff: 26, // camera distance from a focused photo
  idleDrift: true,

  // interaction
  hoverScale: 1.1,
};

// Deterministic 32-bit hash from a string (stable across reloads).
export function hash(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Seeded [0,1) PRNG (mulberry32) — deterministic per seed.
export function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
