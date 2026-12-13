import type gsap from "gsap";
import { PARTS, type PartMotion } from "./parts";
import type { SceneStep } from "./steps";

/*
 * The storyboard of BRIEF.md section 4 as one GSAP timeline: what moves in
 * which step. Kept apart from the scroll (useWardrobeTimeline), so tests can
 * play it through without a browser.
 */

/** Everything the timeline moves; the scene reads it on every frame. */
export type WardrobeMotion = {
  /** One per part, in the order of PARTS. */
  parts: PartMotion[];
  /** Step 5: from the view from above to three quarters at eye level. */
  camera: number;
  /** Step 5: the light goes from white to warm. */
  warmth: number;
  /** Step 6: wall and floor of the room come up. */
  room: number;
};

export const createMotion = (): WardrobeMotion => ({
  parts: PARTS.map(() => ({ lift: 0, fly: 0, settle: 0, swing: 0 })),
  camera: 0,
  warmth: 0,
  room: 0,
});

/**
 * Up, across and gently down: the curve of the brief for every motion. Each
 * motion starts and ends at rest, so where one follows another (a part
 * flies, then sets down) the speed goes through nought instead of jumping.
 */
const EASE = "power2.inOut";

/**
 * The stretch of the pinned scroll (0 to 1) each motion takes. The captions
 * keep the steps of the brief (STEP_RANGES); the motion of a step starts a
 * little before its caption, while the last part of the step before sets
 * down, so the scene never stands still between two steps. Step 3 (seven
 * parts) and the handles have more room than their captions, the camera
 * goes down to eye level over all of step 5 and a little after it.
 */
const STRETCH = {
  lift: [0, 0.14],
  carcass: [0.12, 0.4],
  interior: [0.36, 0.555],
  doors: [0.53, 0.695],
  swing: [0.68, 0.755],
  handles: [0.7, 0.88],
  camera: [0.74, 0.93],
  room: [0.9, 1],
} as const satisfies Record<string, readonly [number, number]>;

/**
 * Within its turn: how much of a part's time each of its motions takes.
 * A part flies to the start of its last stretch and comes to rest there,
 * then sets down into its place.
 */
const FLY_AND_SETTLE = [
  ["fly", 0.7],
  ["settle", 0.3],
] as const;

type Phases<T> = readonly (readonly [keyof T & string, number])[];

/**
 * Tweens the keys of `phases` of each target from 0 to 1, one after the
 * other, each taking its weight's share of the target's turn. A turn takes
 * `share` of [from, to]; the turns start one after another, evenly spread
 * over the rest, so the last one ends at `to`.
 */
function inTurn<T extends object>(
  timeline: gsap.core.Timeline,
  targets: T[],
  phases: Phases<T>,
  [from, to]: readonly [number, number],
  share: number,
) {
  const length = to - from;
  const turn = targets.length > 1 ? length * share : length;
  const offset =
    targets.length > 1 ? (length - turn) / (targets.length - 1) : 0;
  const weights = phases.reduce((sum, [, weight]) => sum + weight, 0);
  targets.forEach((target, index) => {
    let at = from + index * offset;
    for (const [key, weight] of phases) {
      const duration = (turn * weight) / weights;
      timeline.to(target, { [key]: 1, duration, ease: EASE }, at);
      at += duration;
    }
  });
}

/** The motions of the parts that arrive in `step`, in the order of PARTS. */
const motionsOf = (motion: WardrobeMotion, step: SceneStep): PartMotion[] =>
  PARTS.flatMap((part, index) =>
    part.step === step ? [motion.parts[index]] : [],
  );

/** The motions of the parts in the stack; rail and handles lie beside it. */
const stackedOf = (motion: WardrobeMotion): PartMotion[] =>
  PARTS.flatMap((part, index) =>
    part.stack.layer === null ? [] : [motion.parts[index]],
  );

/**
 * The storyboard on a timeline exactly 1 long, so its time is the progress
 * of the pinned scroll.
 */
export function buildTimeline(
  timeline: gsap.core.Timeline,
  motion: WardrobeMotion,
) {
  // 1 Zuschnitt: the stack loosens, one layer after another from the top.
  inTurn(timeline, stackedOf(motion), [["lift", 1]], STRETCH.lift, 0.35);
  // 2 Korpus: sides, base, top and divider.
  const carcass = motionsOf(motion, 2);
  inTurn(timeline, carcass, FLY_AND_SETTLE, STRETCH.carcass, 0.5);
  // 3 Innenleben: shelves, rail and back panel.
  const interior = motionsOf(motion, 3);
  inTurn(timeline, interior, FLY_AND_SETTLE, STRETCH.interior, 0.5);
  // 4 Fronten: the doors come in open onto their hinges, then close one
  // after the other.
  const doors = motionsOf(motion, 4);
  inTurn(timeline, doors, FLY_AND_SETTLE, STRETCH.doors, 0.75);
  inTurn(timeline, doors, [["swing", 1]], STRETCH.swing, 0.8);
  // 5 Montage: the handles, the camera goes down to eye level and the
  // light warms.
  inTurn(timeline, motionsOf(motion, 5), FLY_AND_SETTLE, STRETCH.handles, 0.85);
  inTurn(timeline, [motion], [["camera", 1]], STRETCH.camera, 1);
  inTurn(timeline, [motion], [["warmth", 1]], STRETCH.camera, 1);
  // 6 Fertig: the room around the wardrobe.
  inTurn(timeline, [motion], [["room", 1]], STRETCH.room, 1);
}
