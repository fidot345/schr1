import type gsap from "gsap";
import { PARTS, type PartMotion, turnOf, type WardrobePart } from "./parts";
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
  parts: PARTS.map(() => ({ lift: 0, fly: 0, turn: 0, settle: 0, swing: 0 })),
  camera: 0,
  warmth: 0,
  room: 0,
});

/**
 * Up, across and gently down, for every motion. Each motion starts and
 * ends at rest, so where one follows another (a part flies, then sets
 * down) the speed goes through nought instead of jumping. A sine, not the
 * brief's power2 (a cubic in GSAP): at its fastest only 1.6 times its mean
 * speed instead of 3 times, and no sudden turn from speeding up to slowing
 * down halfway (Maxon, session 62: calmer, without jerks).
 */
const EASE = "sine.inOut";

/**
 * The stretch of the pinned scroll (0 to 1) each motion takes. The captions
 * keep the steps of the brief (STEP_RANGES); the motion of a step starts a
 * little before its caption, while the last part of the step before sets
 * down, so the scene never stands still between two steps. Step 3 (seven
 * parts) and the handles have more room than their captions, the back
 * panel a stretch of its own at the end of step 3, the camera goes down to
 * eye level over all of step 5 and a little after it.
 */
const STRETCH = {
  lift: [0, 0.14],
  carcass: [0.12, 0.4],
  interior: [0.355, 0.53],
  back: [0.475, 0.585],
  doors: [0.53, 0.695],
  swing: [0.68, 0.755],
  handles: [0.7, 0.88],
  camera: [0.74, 0.93],
  room: [0.9, 1],
} as const satisfies Record<string, readonly [number, number]>;

/**
 * How a part's slot of time is shared: it flies to the start of its last
 * stretch, stays there at rest for a moment, over its place, and sets down.
 */
const FLIGHT = { fly: 0.62, rest: 0.08, settle: 0.3 };

type Phases<T> = readonly (readonly [keyof T & string, number])[];

/**
 * `count` slots of time in [from, to], one per target: how long each one
 * is, `share` of the stretch, and the gap between their starts, so the
 * last one ends at `to`.
 */
function slotsIn(
  count: number,
  [from, to]: readonly [number, number],
  share: number,
) {
  const length = to - from;
  const slot = count > 1 ? length * share : length;
  const offset = count > 1 ? (length - slot) / (count - 1) : 0;
  return { slot, offset };
}

/**
 * Tweens the keys of `phases` of each target from 0 to 1, one after the
 * other, each taking its weight's share of the target's slot. The slots
 * start one after another in `stretch` (slotsIn).
 */
function inTurn<T extends object>(
  timeline: gsap.core.Timeline,
  targets: T[],
  phases: Phases<T>,
  stretch: readonly [number, number],
  share: number,
) {
  const { slot, offset } = slotsIn(targets.length, stretch, share);
  const weights = phases.reduce((sum, [, weight]) => sum + weight, 0);
  targets.forEach((target, index) => {
    let at = stretch[0] + index * offset;
    for (const [key, weight] of phases) {
      const duration = (slot * weight) / weights;
      timeline.to(target, { [key]: 1, duration, ease: EASE }, at);
      at += duration;
    }
  });
}

type Flight = { part: WardrobePart; motion: PartMotion };

/**
 * The flights of `flights`, one after another in their slots as inTurn
 * spreads them: each part flies to rest over its place and turns on the
 * way, in its own share of the flight's time (turnOf), stays at rest for a
 * moment and sets down. The turn is a motion of its own, in time: tied to
 * the way, it took the speed of the way on top of its own (session 62: the
 * left door turned by 166° per 1 % of the scroll).
 */
function flightsIn(
  timeline: gsap.core.Timeline,
  flights: Flight[],
  stretch: readonly [number, number],
  share: number,
) {
  const { slot, offset } = slotsIn(flights.length, stretch, share);
  const fly = slot * FLIGHT.fly;
  flights.forEach(({ part, motion }, index) => {
    const start = stretch[0] + index * offset;
    const [turnFrom, turnTo] = turnOf(part);
    timeline.to(motion, { fly: 1, duration: fly, ease: EASE }, start);
    timeline.to(
      motion,
      { turn: 1, duration: fly * (turnTo - turnFrom), ease: EASE },
      start + fly * turnFrom,
    );
    timeline.to(
      motion,
      { settle: 1, duration: slot * FLIGHT.settle, ease: EASE },
      start + fly + slot * FLIGHT.rest,
    );
  });
}

/** The parts that arrive in `step` with their motions, in the order of PARTS. */
const flightsOf = (motion: WardrobeMotion, step: SceneStep): Flight[] =>
  PARTS.flatMap((part, index) =>
    part.step === step ? [{ part, motion: motion.parts[index] }] : [],
  );

/** The motions of the parts that arrive in `step`, in the order of PARTS. */
const motionsOf = (motion: WardrobeMotion, step: SceneStep): PartMotion[] =>
  flightsOf(motion, step).map((flight) => flight.motion);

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
  flightsIn(timeline, flightsOf(motion, 2), STRETCH.carcass, 0.5);
  // 3 Innenleben: shelves and rail, then the back panel closes the back.
  // It lies under the shelves, so it rises once they are off the stack.
  const interior = flightsOf(motion, 3);
  const back = interior.splice(-1);
  flightsIn(timeline, interior, STRETCH.interior, 0.54);
  flightsIn(timeline, back, STRETCH.back, 1);
  // 4 Fronten: the doors come in open onto their hinges, then close one
  // after the other.
  flightsIn(timeline, flightsOf(motion, 4), STRETCH.doors, 0.8);
  inTurn(timeline, motionsOf(motion, 4), [["swing", 1]], STRETCH.swing, 0.8);
  // 5 Montage: the handles, the camera goes down to eye level and the
  // light warms.
  flightsIn(timeline, flightsOf(motion, 5), STRETCH.handles, 0.85);
  inTurn(timeline, [motion], [["camera", 1]], STRETCH.camera, 1);
  inTurn(timeline, [motion], [["warmth", 1]], STRETCH.camera, 1);
  // 6 Fertig: the room around the wardrobe.
  inTurn(timeline, [motion], [["room", 1]], STRETCH.room, 1);
}
