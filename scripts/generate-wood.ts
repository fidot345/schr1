/*
 * Draws the wood of the 3D wardrobe in code, BRIEF.md section 4
 * "Материалы и свет": the oak of the boards (colour, relief as normals,
 * roughness) and the light plywood of the back panel (colour). No photo,
 * no scan, nothing from another site; the same seed gives the same files.
 *
 *   node scripts/generate-wood.ts
 *
 * writes public/textures/oak/{color,normal,roughness}-{2k,1k}.webp and
 * public/textures/birch/color-{2k,1k}.webp: 2K for a computer, 1K for a
 * phone or tablet (quality.ts). Not part of the build: run it after a
 * change here and commit the files.
 *
 * The oak is a model of the log, not a picture of one. A tile is a panel
 * of veneer leaves side by side, each sliced from a log of its own: its
 * growth rings are circles round the pith, cut by a plane a few
 * centimetres from it, so they show as the arches ("cathedrals") of
 * flat-sawn oak where the plane wanders through them, and as straight
 * lines towards the edges of the leaf. Each ring starts with a band of
 * large pores (earlywood) and darkens through its latewood; rays show as
 * short flecks, fibres as faint streaks; a few small knots bend the rings
 * round them. The relief (pores sunk, knot rims cracked) gives the normals
 * and the roughness, so the light runs along the grain.
 *
 * Every pattern repeats exactly once per tile in both directions, so the
 * texture tiles without a seam (the wrap is one more joint between leaves).
 * A tile is not square: TILE metres across the grain and along it, so the
 * pixels go where the wood changes fast, across.
 */

import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/** The seed of every random choice: the year the Schreinerei was founded. */
export const SEED = 1989;

/**
 * One tile of each wood in metres, across the grain and along it; the same
 * as TILE in src/components/wardrobe/grain.ts (a test holds them equal).
 * No board is wider or longer than its tile, so none shows its wood twice.
 */
export const TILE = {
  oak: { across: 0.75, along: 2.25 },
  birch: { across: 1.25, along: 2.5 },
} as const;

/** The two sets: 2K for a computer, 1K for a phone or tablet. */
export const SIZES = { "2k": 2048, "1k": 1024 } as const;

/** The most bytes a file of each set may have (BRIEF.md "Скорость"). */
export const MAX_BYTES = { "2k": 600 * 1024, "1k": 200 * 1024 } as const;

/** Samples per pixel along each side: fine pores without flicker. */
const SUPERSAMPLE = 2;

/* ---------------------------------------------------------------- noise */

/** A small fast random generator (mulberry32): the same seed, the same numbers. */
export function random(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(x: number, y: number, seed: number): number {
  let h =
    Math.imul(x, 0x27d4eb2d) ^
    Math.imul(y, 0x165667b1) ^
    Math.imul(seed, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

const DIRECTIONS = 16;
const GX = Array.from({ length: DIRECTIONS }, (_, i) =>
  Math.cos((2 * Math.PI * i) / DIRECTIONS),
);
const GY = Array.from({ length: DIRECTIONS }, (_, i) =>
  Math.sin((2 * Math.PI * i) / DIRECTIONS),
);

const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const wrap = (i: number, n: number) => ((i % n) + n) % n;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
const fraction = (x: number) => x - Math.floor(x);

/**
 * Gradient noise, about −0.7 to 0.7, that repeats every `px` cells in x
 * and every `py` cells in y (whole numbers).
 */
export function noise(
  x: number,
  y: number,
  px: number,
  py: number,
  seed: number,
): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const xa = wrap(x0, px);
  const xb = wrap(x0 + 1, px);
  const ya = wrap(y0, py);
  const yb = wrap(y0 + 1, py);
  const ga = hash(xa, ya, seed) % DIRECTIONS;
  const gb = hash(xb, ya, seed) % DIRECTIONS;
  const gc = hash(xa, yb, seed) % DIRECTIONS;
  const gd = hash(xb, yb, seed) % DIRECTIONS;
  const a = GX[ga] * fx + GY[ga] * fy;
  const b = GX[gb] * (fx - 1) + GY[gb] * fy;
  const c = GX[gc] * fx + GY[gc] * (fy - 1);
  const d = GX[gd] * (fx - 1) + GY[gd] * (fy - 1);
  const u = fade(fx);
  return lerp(lerp(a, b, u), lerp(c, d, u), fade(fy));
}

/**
 * Noise over a tile (u, v from 0 to 1, repeating): `across` × `along`
 * cells in the first octave, each further octave twice as fine and half
 * as strong.
 */
export function tileNoise(
  u: number,
  v: number,
  across: number,
  along: number,
  octaves: number,
  seed: number,
): number {
  let sum = 0;
  let weight = 1;
  let total = 0;
  for (let octave = 0; octave < octaves; octave++) {
    const scale = 2 ** octave;
    const ca = across * scale;
    const cl = along * scale;
    sum += weight * noise(u * ca, v * cl, ca, cl, seed + octave * 101);
    total += weight;
    weight /= 2;
  }
  return sum / total;
}

/* ------------------------------------------------------------------ oak */

/** One veneer leaf of the panel, sliced from a log of its own. */
type Leaf = {
  /** Where it starts across the tile and how wide it is (m). */
  start: number;
  width: number;
  /** Where the pith of its log lies across the leaf (m from its start). */
  pith: number;
  /** How far the cut runs from the pith (m), and how much that wanders along the leaf. */
  depth: number;
  wave: number;
  /** Rings the cut reaches along one tile (a whole number: the leaf repeats). */
  climb: number;
  /** How askew the cut runs across the leaf. */
  tilt: number;
  /** How wide a growth ring is (m). */
  ring: number;
  /** Where the first ring starts, in rings. */
  phase: number;
  /** The share of a ring that is earlywood. */
  early: number;
  /** Lighter or darker than the others. */
  tone: number;
  seed: number;
};

/** A small knot: where it sits, its core and how it bends the rings. */
type Knot = {
  x: number;
  z: number;
  /** Radius of its core across the grain (m). */
  core: number;
  /** How much longer it is along the grain than across. */
  stretch: number;
  /** How many rings it pushes aside. */
  swirl: number;
  /** The direction of the crack through its core, or null for none. */
  crack: number | null;
};

export type OakPlan = { leaves: Leaf[]; knots: Knot[] };

/** The leaves and knots of the oak panel, from `seed`. */
export function oakPlan(seed: number): OakPlan {
  const next = random(seed);
  const between = (from: number, to: number) => from + (to - from) * next();
  const { across, along } = TILE.oak;

  const widths: number[] = [];
  let left = across;
  while (left > 0.3) {
    const width = between(0.15, 0.26);
    widths.push(width);
    left -= width;
  }
  widths.push(left);
  // The narrow rest shares its width with the leaf before it.
  if (left < 0.13 && widths.length > 1) {
    const rest = widths.pop() ?? 0;
    widths[widths.length - 1] += rest / 2;
    widths[0] += rest / 2;
  }

  let start = 0;
  const leaves = widths.map((width, index): Leaf => {
    const leaf: Leaf = {
      start,
      width,
      pith: width / 2 + between(-0.35, 0.35) * width,
      depth: between(0.03, 0.075),
      wave: between(0.008, 0.014),
      climb: 22 + Math.floor(next() * 18),
      tilt: between(-0.2, 0.2),
      ring: between(0.0028, 0.0042),
      phase: between(0, 1),
      early: between(0.2, 0.3),
      tone: between(0.96, 1.03),
      seed: seed + 1000 * (index + 1),
    };
    start += width;
    return leaf;
  });

  // Few and small: a calm oak with a little life, not a rustic one.
  const knots: Knot[] = [];
  for (let index = 0; index < 4; index++) {
    const leaf = leaves[Math.floor(next() * leaves.length)];
    const small = index === 3;
    knots.push({
      x: leaf.start + leaf.width * between(0.3, 0.7),
      z: (along * (index + between(0.15, 0.85))) / 4,
      core: small ? between(0.0018, 0.0028) : between(0.004, 0.0075),
      stretch: between(1.3, 1.9),
      swirl: small ? between(1.5, 2.5) : between(3.5, 6),
      crack: !small && next() < 0.6 ? between(-0.5, 0.5) : null,
    });
  }
  return { leaves, knots };
}

/** What one point of the wood looks like: sRGB colour 0–255, roughness 0–1, height (m). */
export type Sample = {
  red: number;
  green: number;
  blue: number;
  roughness: number;
  height: number;
};

export const emptySample = (): Sample => ({
  red: 0,
  green: 0,
  blue: 0,
  roughness: 0,
  height: 0,
});

/** Colours of the oak, sRGB: oiled, a warm honey tone. */
const OAK = {
  light: [186, 148, 102],
  late: [146, 106, 66],
  pore: [100, 68, 40],
  knot: [118, 80, 46],
  knotDark: [78, 50, 28],
  rim: [58, 37, 22],
} as const;

/** Cells of the fine patterns over one oak tile, across × along. */
const OAK_CELLS = {
  /** Pores: about 0.5 mm across, 9 mm along. */
  pores: [1500, 250],
  /** Rays: about 0.8 mm across, 25 mm along. */
  rays: [940, 90],
  /** Fibres: about 2.5 mm across, 19 cm along. */
  fibres: [300, 12],
} as const;

/**
 * Noise over the rings, about `perRing` cells a ring, that repeats every
 * `climb` rings: from one end of the tile to the other the cut reaches
 * `climb` more rings, so the far end goes on as the near end starts.
 */
function ringNoise(ring: number, climb: number, perRing: number, seed: number) {
  const cells = Math.max(1, Math.round(climb * perRing));
  return noise((ring / climb) * cells, 0.5, cells, 8, seed);
}

/** Distance from `a` to `b` on a ring of length `length`, with sign. */
const across = (a: number, b: number, length: number) => {
  const d = wrap(a - b, length);
  return d > length / 2 ? d - length : d;
};

/**
 * The oak at (u, v) of a tile (0 to 1 across and along, repeating),
 * written into `out`.
 */
export function sampleOak(plan: OakPlan, u: number, v: number, out: Sample) {
  const { across: width, along: length } = TILE.oak;
  const tu = fraction(u);
  const tv = fraction(v);
  const x = tu * width;
  const z = tv * length;

  let leaf = plan.leaves[plan.leaves.length - 1];
  for (const candidate of plan.leaves) {
    if (x < candidate.start + candidate.width) {
      leaf = candidate;
      break;
    }
  }

  // The log is not straight: its pith drifts across the leaf.
  const pith =
    leaf.start +
    leaf.pith +
    0.025 * noise(0.5, tv * 3, 8, 3, leaf.seed + 9) +
    0.008 * noise(0.5, tv * 11, 8, 11, leaf.seed + 13);
  const dx = x - pith;
  // The cut wanders a little towards the pith and away; it is a little
  // askew across the leaf too.
  const y =
    leaf.depth +
    leaf.wave * noise(0.5, tv * 4, 8, 4, leaf.seed) +
    leaf.wave * 0.5 * noise(0.5, tv * 13, 8, 13, leaf.seed + 7) +
    leaf.tilt * dx;
  // Rings are no perfect circles.
  const r =
    Math.hypot(dx, y) + 0.0028 * tileNoise(tu, tv, 10, 5, 3, leaf.seed + 3);
  // The log tapers: along the leaf the cut reaches ring after ring, so
  // every ring ends in an arch that points up the board, the "cathedrals"
  // of flat-sawn oak. A whole number of rings per tile: it repeats.
  let ring =
    r / leaf.ring +
    leaf.climb * tv +
    5 * noise(0.5, tv * 3, 8, 3, leaf.seed + 17) +
    leaf.phase;
  // Years of slow and fast growth: the width of the rings wanders.
  ring += 2.6 * ringNoise(ring, leaf.climb, 0.07, leaf.seed + 5);

  // The knots bend the rings round them.
  let knotDistance = Number.POSITIVE_INFINITY;
  let nearest: Knot | null = null;
  let knotDx = 0;
  let knotDz = 0;
  let shade = 0;
  for (const knot of plan.knots) {
    const kx = across(x, knot.x, width);
    const kz = across(z, knot.z, length);
    const d = Math.hypot(kx, kz / knot.stretch);
    const reach = d / (knot.core * 3.4);
    if (reach < 4) {
      ring += knot.swirl * Math.exp(-reach * reach);
      shade = Math.max(shade, Math.exp(-((d / (knot.core * 2.2)) ** 2)));
    }
    if (d / knot.core < knotDistance) {
      knotDistance = d / knot.core;
      nearest = knot;
      knotDx = kx;
      knotDz = kz / knot.stretch;
    }
  }

  const p = fraction(ring);
  const early =
    smooth(0, 0.04, p) * (1 - smooth(leaf.early - 0.06, leaf.early + 0.04, p));
  const late = smooth(leaf.early, 1, p);

  const poreNoise = noise(
    tu * OAK_CELLS.pores[0],
    tv * OAK_CELLS.pores[1],
    OAK_CELLS.pores[0],
    OAK_CELLS.pores[1],
    SEED + 21,
  );
  // A band of large pores at the start of each ring, few in the latewood.
  const pore =
    smooth(-0.1, 0.2, poreNoise) * early +
    0.5 * smooth(0.3, 0.45, poreNoise) * (1 - early);
  const rayNoise = noise(
    tu * OAK_CELLS.rays[0],
    tv * OAK_CELLS.rays[1],
    OAK_CELLS.rays[0],
    OAK_CELLS.rays[1],
    SEED + 31,
  );
  const ray = smooth(0.4, 0.55, rayNoise);
  const fibre = tileNoise(
    tu,
    tv,
    OAK_CELLS.fibres[0],
    OAK_CELLS.fibres[1],
    2,
    SEED + 41,
  );
  const mottle = tileNoise(tu, tv, 3, 2, 3, SEED + 51);

  const base = 0.08 + 0.8 * late ** 1.3;
  let red = lerp(OAK.light[0], OAK.late[0], base);
  let green = lerp(OAK.light[1], OAK.late[1], base);
  let blue = lerp(OAK.light[2], OAK.late[2], base);
  const poreMix = 0.65 * pore;
  red = lerp(red, OAK.pore[0], poreMix);
  green = lerp(green, OAK.pore[1], poreMix);
  blue = lerp(blue, OAK.pore[2], poreMix);
  // Runs of good and poor years: groups of rings lighter or darker, the
  // figure one sees from afar.
  const years = ringNoise(ring, leaf.climb, 0.16, leaf.seed + 19);
  const light =
    leaf.tone *
    (1 + 0.16 * years) *
    (1 - 0.1 * ray) *
    (1 + 0.06 * fibre) *
    (1 + 0.07 * mottle) *
    (1 - 0.16 * shade);
  red *= light;
  green *= light;
  blue *= light;

  // Lightly brushed: the soft earlywood a little lower than the latewood.
  let height = -0.9 * pore - 0.7 * early + 0.15 * fibre + 0.15 * late;
  let roughness = 0.5 + 0.07 * early + 0.25 * pore + 0.05 * mottle + 0.04 * ray;

  // The core of the nearest knot: tight rings of its own, a dark rim.
  if (nearest && knotDistance < 1.6) {
    const d = knotDistance;
    const own = fraction(
      (d * nearest.core) / 0.0009 +
        0.6 * noise(knotDx * 900, knotDz * 900, 1 << 20, 1 << 20, SEED + 61),
    );
    const tight = 0.5 + 0.5 * Math.cos(2 * Math.PI * own);
    const inside = 1 - smooth(0.85, 1.02, d);
    const rim = Math.exp(-(((d - 1) / 0.1) ** 2));
    let crack = 0;
    if (nearest.crack !== null && d < 0.95) {
      const along = Math.cos(nearest.crack);
      const side = Math.sin(nearest.crack);
      const off = Math.abs(knotDx * side - knotDz * along) / nearest.core;
      crack = Math.exp(-((off / 0.045) ** 2)) * smooth(0.95, 0.6, d);
    }
    const kr = lerp(OAK.knot[0], OAK.knotDark[0], tight * 0.7);
    const kg = lerp(OAK.knot[1], OAK.knotDark[1], tight * 0.7);
    const kb = lerp(OAK.knot[2], OAK.knotDark[2], tight * 0.7);
    red = lerp(red, kr, inside);
    green = lerp(green, kg, inside);
    blue = lerp(blue, kb, inside);
    const dark = Math.min(1, 0.85 * rim + crack);
    red = lerp(red, OAK.rim[0], dark);
    green = lerp(green, OAK.rim[1], dark);
    blue = lerp(blue, OAK.rim[2], dark);
    height = lerp(height, 0.3 + 0.1 * tight, inside) - 2 * rim - 2.5 * crack;
    roughness = lerp(roughness, 0.42, inside) + 0.15 * rim + 0.2 * crack;
  }

  out.red = red;
  out.green = green;
  out.blue = blue;
  out.roughness = roughness;
  // In tenths of a millimetre above, so in metres here.
  out.height = height * 1e-4;
}

/* ---------------------------------------------------------------- birch */

/** Rings across one birch tile: about 4.8 mm each. */
const BIRCH_RINGS = 260;
const BIRCH = { base: [233, 219, 193], line: [212, 191, 156] } as const;

/**
 * The light plywood of the back panel at (u, v): a rotary-cut face, its
 * rings long wavy lines of low contrast. Only colour; flat and matt.
 */
export function sampleBirch(u: number, v: number, out: Sample) {
  const tu = fraction(u);
  const tv = fraction(v);
  const ring =
    tu * BIRCH_RINGS +
    4 * tileNoise(tu, tv, 4, 2, 4, SEED + 71) +
    0.8 * tileNoise(tu, tv, 24, 5, 2, SEED + 73);
  const p = fraction(ring);
  const line = Math.exp(-(((p - 0.85) / 0.07) ** 2));
  const fibre = tileNoise(tu, tv, 400, 10, 2, SEED + 79);
  const mottle = tileNoise(tu, tv, 3, 2, 3, SEED + 83);
  const light = (1 + 0.025 * fibre) * (1 + 0.035 * mottle);
  out.red = lerp(BIRCH.base[0], BIRCH.line[0], 0.55 * line) * light;
  out.green = lerp(BIRCH.base[1], BIRCH.line[1], 0.55 * line) * light;
  out.blue = lerp(BIRCH.base[2], BIRCH.line[2], 0.55 * line) * light;
  out.roughness = 0.7;
  out.height = 0;
}

/* --------------------------------------------------------------- render */

export type Wood = keyof typeof TILE;

/** A rendered tile: colour (3 per pixel), roughness and height (1 per pixel). */
export type Picture = {
  size: number;
  color: Float32Array;
  roughness: Float32Array;
  height: Float32Array;
};

/**
 * Renders `wood` at `size` × `size` pixels, `supersample`² samples per
 * pixel. The first row is the far end of the grain (v = 1): textures go
 * to the graphics card upside down.
 */
export function render(
  wood: Wood,
  size: number,
  supersample = SUPERSAMPLE,
): Picture {
  const plan = oakPlan(SEED);
  const color = new Float32Array(size * size * 3);
  const roughness = new Float32Array(size * size);
  const height = new Float32Array(size * size);
  const sample = emptySample();
  const samples = supersample * supersample;

  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      let red = 0;
      let green = 0;
      let blue = 0;
      let rough = 0;
      let high = 0;
      for (let sy = 0; sy < supersample; sy++) {
        const v = 1 - (row + (sy + 0.5) / supersample) / size;
        for (let sx = 0; sx < supersample; sx++) {
          const u = (column + (sx + 0.5) / supersample) / size;
          if (wood === "oak") sampleOak(plan, u, v, sample);
          else sampleBirch(u, v, sample);
          red += sample.red;
          green += sample.green;
          blue += sample.blue;
          rough += sample.roughness;
          high += sample.height;
        }
      }
      const at = row * size + column;
      color[at * 3] = red / samples;
      color[at * 3 + 1] = green / samples;
      color[at * 3 + 2] = blue / samples;
      roughness[at] = rough / samples;
      height[at] = high / samples;
    }
  }
  return { size, color, roughness, height };
}

/** The same picture at half the size, each pixel the mean of four. */
export function halve(picture: Picture): Picture {
  const size = picture.size / 2;
  const color = new Float32Array(size * size * 3);
  const roughness = new Float32Array(size * size);
  const height = new Float32Array(size * size);
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const at = row * size + column;
      for (const [dy, dx] of [
        [0, 0],
        [0, 1],
        [1, 0],
        [1, 1],
      ]) {
        const from = (row * 2 + dy) * picture.size + column * 2 + dx;
        for (let channel = 0; channel < 3; channel++) {
          color[at * 3 + channel] += picture.color[from * 3 + channel] / 4;
        }
        roughness[at] += picture.roughness[from] / 4;
        height[at] += picture.height[from] / 4;
      }
    }
  }
  return { size, color, roughness, height };
}

/**
 * Tangent-space normals (OpenGL: green up the picture, as three reads
 * them) from the height of a tile `across` × `along` metres, 0–255 per
 * channel. The neighbours wrap round the edges: the normals tile too.
 */
export function normalsOf(
  height: Float32Array,
  size: number,
  tile: { across: number; along: number },
): Uint8Array {
  const pixels = new Uint8Array(size * size * 3);
  const du = tile.across / size;
  const dv = tile.along / size;
  for (let row = 0; row < size; row++) {
    const up = wrap(row - 1, size) * size;
    const down = wrap(row + 1, size) * size;
    for (let column = 0; column < size; column++) {
      const left = wrap(column - 1, size);
      const right = wrap(column + 1, size);
      const slopeU =
        (height[row * size + right] - height[row * size + left]) / (2 * du);
      // The row above is further along the grain.
      const slopeV = (height[up + column] - height[down + column]) / (2 * dv);
      const length = Math.hypot(slopeU, slopeV, 1);
      const at = (row * size + column) * 3;
      pixels[at] = toByte((-slopeU / length) * 0.5 + 0.5);
      pixels[at + 1] = toByte((-slopeV / length) * 0.5 + 0.5);
      pixels[at + 2] = toByte((1 / length) * 0.5 + 0.5);
    }
  }
  return pixels;
}

const toByte = (unit: number) =>
  Math.min(255, Math.max(0, Math.round(unit * 255)));

/** sRGB colour 0–255 as bytes. */
export function colorBytes(picture: Picture): Uint8Array {
  return Uint8Array.from(picture.color, (value) =>
    Math.min(255, Math.max(0, Math.round(value))),
  );
}

/** Roughness 0–1 as bytes, one channel. */
export function roughnessBytes(picture: Picture): Uint8Array {
  return Uint8Array.from(picture.roughness, toByte);
}

/* ----------------------------------------------------------------- files */

const OUT = fileURLToPath(new URL("../public/textures/", import.meta.url));

async function write(
  file: string,
  pixels: Uint8Array,
  size: number,
  channels: 1 | 3,
  quality: number,
) {
  const { default: sharp } = await import("sharp");
  const target = path.join(OUT, file);
  await mkdir(path.dirname(target), { recursive: true });
  const info = await sharp(pixels, {
    raw: { width: size, height: size, channels },
  })
    .webp({ quality, effort: 6, smartSubsample: channels === 3 })
    .toFile(target);
  console.log(`${file}: ${(info.size / 1024).toFixed(1)} KB`);
}

/** WebP quality of each map: the normals need it most. */
const QUALITY = { color: 80, normal: 82, roughness: 50 } as const;

async function main() {
  for (const wood of ["oak", "birch"] as const) {
    const started = Date.now();
    const large = render(wood, SIZES["2k"]);
    const small = halve(large);
    for (const [set, picture] of [
      ["2k", large],
      ["1k", small],
    ] as const) {
      await write(
        `${wood}/color-${set}.webp`,
        colorBytes(picture),
        picture.size,
        3,
        QUALITY.color,
      );
      if (wood !== "oak") continue;
      await write(
        `${wood}/normal-${set}.webp`,
        normalsOf(picture.height, picture.size, TILE.oak),
        picture.size,
        3,
        QUALITY.normal,
      );
      await write(
        `${wood}/roughness-${set}.webp`,
        roughnessBytes(picture),
        picture.size,
        1,
        QUALITY.roughness,
      );
    }
    console.log(`${wood}: ${((Date.now() - started) / 1000).toFixed(1)} s`);
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await main();
}
