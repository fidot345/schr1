/*
 * How much the scene asks of the graphics card, BRIEF.md section 4
 * "Скорость", on two levels.
 *
 * A build (Quality) is what a canvas is made with: smooth edges, the size
 * of the wood textures, the light all round. A phone short of memory or
 * cores starts one build lighter; each time the scene has to be built
 * anew (its WebGL context lost or not made), it goes one build lighter
 * still. The still picture comes only when that has not helped either
 * (Maxon, session 37).
 *
 * Within a build, the scene measures its frame rate and steps down a
 * ladder of details (Detail) while it runs: fewer pixels, softer or no
 * real shadows, until it holds about 60 frames a second (Maxon, session
 * 63: a sharper, more detailed wardrobe on a phone, as smooth as before).
 */

export type Quality = {
  /** Smooth edges (multisampling): the most memory per pixel. */
  antialias: boolean;
  /** The longest side of the wood textures, in pixels, at most TEXTURE_CEILING. */
  textureSize: number;
  /** How sharp the wood stays on a board seen at a slant (anisotropic filtering). */
  anisotropy: number;
  /** Resolution of the soft shadows on the floor. */
  contactShadows: number;
  /** Resolution of each side of the cube with the light all round. */
  environment: number;
  /** The step of DETAILS the build starts with. */
  detail: number;
};

/**
 * What can change while the scene runs, without building it anew: how
 * sharp it is and how fine its shadows are.
 */
export type Detail = {
  /** The most canvas pixels per CSS pixel; fewer if the screen has fewer. */
  density: number;
  /** Side of the map of the real shadows from the light, in pixels; 0 for none. */
  shadows: number;
};

/**
 * From the sharpest down, each step a little lighter than the one before,
 * the least visible first: pixels a phone's screen hardly shows, then
 * softer shadows, then none (the light changes with them), then the
 * coarsest canvas.
 */
export const DETAILS: readonly Detail[] = [
  { density: 2.5, shadows: 2048 },
  { density: 2, shadows: 2048 },
  { density: 1.75, shadows: 1024 },
  { density: 1.5, shadows: 0 },
  { density: 1, shadows: 0 },
];

export const QUALITIES: readonly Quality[] = [
  {
    antialias: true,
    textureSize: 2048,
    anisotropy: 16,
    contactShadows: 512,
    environment: 256,
    detail: 0,
  },
  {
    antialias: false,
    textureSize: 512,
    anisotropy: 8,
    contactShadows: 256,
    environment: 128,
    detail: 3,
  },
  {
    antialias: false,
    textureSize: 512,
    anisotropy: 4,
    contactShadows: 256,
    environment: 64,
    detail: 4,
  },
];

/**
 * The most canvas pixels per CSS pixel. On a computer the brief's 1.75; a
 * phone or tablet is held close and has a denser screen (2.6 to 3 pixels
 * per CSS pixel), so up to 2.5 there: more would cost much and show little.
 */
export const DENSITY_CEILING = { computer: 1.75, handheld: 2.5 } as const;

/**
 * The largest wood textures, in pixels (BRIEF.md "Материалы и свет"): the
 * 2K files on a computer, the 1K files on a phone or tablet, which shows
 * the wardrobe smaller and has less memory and bandwidth to spare (Maxon,
 * session 64). Chosen once, when the scene starts.
 */
export const TEXTURE_CEILING = { computer: 2048, handheld: 1024 } as const;

/** The set of files of the wood with textures of `size` pixels at most. */
export const textureSet = (size: number): "2k" | "1k" =>
  size > TEXTURE_CEILING.handheld ? "2k" : "1k";

/** Oak colour, oak roughness, oak normals, back panel colour: the set for textures of `size` pixels at most. */
export function woodFiles(size: number): string[] {
  const set = textureSet(size);
  return [
    `/textures/oak/color-${set}.webp`,
    `/textures/oak/roughness-${set}.webp`,
    `/textures/oak/normal-${set}.webp`,
    `/textures/birch/color-${set}.webp`,
  ];
}

/**
 * How often the scene is built anew, lighter each time, before the still
 * picture takes its place for good.
 */
export const REBUILDS = 3;

/** The quality of the scene's `rebuild`-th build (0 is the first one). */
export function qualityFor(rebuild: number, weak: boolean): Quality {
  const step = Math.min(rebuild + (weak ? 1 : 0), QUALITIES.length - 1);
  return QUALITIES[step];
}

/**
 * The details a canvas steps down through, starting at step `first` of
 * DETAILS, for a screen of `screen` pixels per CSS pixel and a ceiling of
 * `ceiling`. A step that would change nothing there (the screen has fewer
 * pixels than it asks for) is left out: each step is lighter.
 */
export function ladderFor(
  first: number,
  ceiling: number,
  screen: number,
): Detail[] {
  const ladder: Detail[] = [];
  for (const detail of DETAILS.slice(first)) {
    const density = Math.max(1, Math.min(detail.density, ceiling, screen));
    const last = ladder.at(-1);
    if (last?.density === density && last.shadows === detail.shadows) continue;
    ladder.push({ density, shadows: detail.shadows });
  }
  return ladder;
}

/**
 * How the frame rate is judged. The scene draws only when something moves
 * (frameloop "demand"), so the time between two of its frames is either a
 * frame or a pause in the scroll. A gap is measured only when the scene
 * drew in two frames of the page one after the other: a slow graphics
 * card slows the frames of the page too, a pause leaves frames of the page
 * without one of the scene.
 */
export const FRAME_RATE = {
  /** Fewer frames a second than this, and the scene steps down. */
  least: 55,
  /** A step down that does not bring this many times the frames is undone. */
  gain: 1.1,
  /** Gaps measured at once, about half a second at 60 frames a second. */
  gaps: 30,
  /** …or as many as come in this long (ms), at least `fewest` of them. */
  time: 1000,
  fewest: 2,
  /** Gaps not measured after a start or a change: resizing, new shaders. */
  skip: 2,
} as const;

/**
 * Frames a second from the gaps between frames (ms), without the longest
 * tenth: a single hitch (a shader compiled, the page busy) is not a rate.
 */
export function frameRate(gaps: readonly number[]): number {
  const kept = [...gaps]
    .sort((a, b) => a - b)
    .slice(0, gaps.length - Math.floor(gaps.length / 10));
  const mean = kept.reduce((sum, gap) => sum + gap, 0) / kept.length;
  return 1000 / mean;
}

export type FrameMeter = {
  /**
   * A frame of the scene drawn at `now` (ms), `ticks` frames of the page
   * after its previous one: 1 when it drew in the very next one. Returns
   * the frame rate each time enough gaps are measured, otherwise null.
   */
  frame(now: number, ticks: number): number | null;
  /**
   * Starts anew, the first few gaps not measured: after a change of
   * detail, and after the page was hidden (its frames stop then).
   */
  reset(): void;
};

/** Measures the frame rate of runs of frames, FRAME_RATE. */
export function createFrameMeter(): FrameMeter {
  let last: number | null = null;
  let skipped = 0;
  let gaps: number[] = [];
  let time = 0;

  return {
    frame(now, ticks) {
      const previous = last;
      last = now;
      if (previous === null) return null;
      // A pause in the scroll, not a frame: the gaps of the runs of frames
      // round it count all the same.
      if (ticks !== 1) return null;
      const gap = now - previous;
      if (skipped < FRAME_RATE.skip) {
        skipped += 1;
        return null;
      }
      gaps.push(gap);
      time += gap;
      const enough =
        gaps.length >= FRAME_RATE.gaps ||
        (time >= FRAME_RATE.time && gaps.length >= FRAME_RATE.fewest);
      if (!enough) return null;
      const rate = frameRate(gaps);
      gaps = [];
      time = 0;
      return rate;
    },
    reset() {
      last = null;
      skipped = 0;
      gaps = [];
      time = 0;
    },
  };
}

/** Where on its ladder of details the scene stands. */
export type Adaptation = {
  /** The step of the ladder it draws with now. */
  step: number;
  /** After a step down: the frame rate measured one step up. */
  before: number | null;
  /** No more steps: the lightest is reached, or a step down brought no more frames. */
  settled: boolean;
};

export const FIRST_ADAPTATION: Adaptation = {
  step: 0,
  before: null,
  settled: false,
};

/**
 * The next place on a ladder of `steps` details after `fps` was measured
 * at `state`. Fewer than FRAME_RATE.least frames: one step lighter. If the
 * step before brought hardly any more frames, the frame rate is held back
 * by something else (the processor, a phone saving power at 30 frames a
 * second): that step is undone and the scene stays there. Enough frames,
 * or held: the scene keeps what it has.
 */
export function adapt(
  state: Adaptation,
  fps: number,
  steps: number,
): Adaptation {
  if (state.settled) return state;
  if (fps >= FRAME_RATE.least) return { ...state, before: null };
  if (state.before !== null && fps < state.before * FRAME_RATE.gain) {
    return { step: state.step - 1, before: null, settled: true };
  }
  if (state.step + 1 >= steps) return { ...state, before: null, settled: true };
  return { step: state.step + 1, before: fps, settled: false };
}

/** A detail in words, for the console. */
export function describeDetail({ density, shadows }: Detail): string {
  const pixels = `${density} ${density === 1 ? "pixel" : "pixels"} per CSS pixel`;
  return shadows > 0
    ? `${pixels}, real shadows ${shadows}`
    : `${pixels}, no real shadows`;
}

/**
 * What the console says about a frame rate measured on `ladder`, from
 * `before` to `after`: the first measure (`first`) and every change. Null
 * when there is nothing new to say.
 */
export function qualityNote(
  before: Adaptation,
  after: Adaptation,
  fps: number,
  ladder: readonly Detail[],
  first: boolean,
): string | null {
  const rate = `${Math.round(fps)} fps`;
  const detail = describeDetail(ladder[after.step]);
  if (after.step > before.step) return `${rate}, one step lighter: ${detail}.`;
  if (after.step < before.step) {
    return `${rate}, hardly more than one step up: back to ${detail}, kept.`;
  }
  if (after.settled && !before.settled) {
    return `${rate}, the lightest already: ${detail}.`;
  }
  return first ? `${rate}, kept: ${detail}.` : null;
}

/**
 * At most this much memory (GiB, as the browser rounds it) or this many
 * cores make a weak device: an older or cheaper phone.
 */
const WEAK = { memory: 2, cores: 4 };

/**
 * Whether `device` is weak. Chrome and Brave on Android tell their memory;
 * a browser that tells neither memory nor cores counts as not weak.
 */
export function isWeakDevice(device: Navigator): boolean {
  const memory =
    "deviceMemory" in device && typeof device.deviceMemory === "number"
      ? device.deviceMemory
      : undefined;
  const cores = device.hardwareConcurrency;
  return (
    (memory !== undefined && memory <= WEAK.memory) ||
    (cores > 0 && cores <= WEAK.cores)
  );
}
