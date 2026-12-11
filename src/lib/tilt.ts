/*
 * The tilt of a picture drawn in code under the mouse (TiltFrame,
 * AGENTS.md rule 13): a few degrees toward the pointer, back to rest when
 * it leaves. The motion itself is a CSS transition (relief-scene in
 * globals.css); this code only sets two custom properties on the frame.
 *
 * Only for a mouse on a device that can hover, and only without
 * prefers-reduced-motion. A phone, a touch screen and reduced motion keep
 * the picture still: in relief, but at rest.
 */

/** Where the tilt may run. Checked again whenever one of these changes. */
export const TILT_QUERY =
  "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

/** The most the picture turns, in degrees: about the x and the y axis. */
export const MAX_TILT = { x: 3, y: 4 } as const;

export const TILT_X = "--tilt-x";
export const TILT_Y = "--tilt-y";

type Box = { left: number; top: number; width: number; height: number };

const clamp = (value: number): number => Math.min(1, Math.max(-1, value));
const round = (value: number): number => Math.round(value * 100) / 100;

/**
 * The tilt for a pointer at (x, y) over a box: none in the middle, the
 * most at the edges. The side under the pointer gives way, as if pressed.
 */
export function tiltAt(
  x: number,
  y: number,
  box: Box,
): { x: number; y: number } {
  if (box.width <= 0 || box.height <= 0) {
    return { x: 0, y: 0 };
  }
  const across = clamp(((x - box.left) / box.width) * 2 - 1);
  const down = clamp(((y - box.top) / box.height) * 2 - 1);
  return {
    x: round(-down * MAX_TILT.x) || 0,
    y: round(across * MAX_TILT.y) || 0,
  };
}

/** The parts of a DOM element the tilt uses; tests pass a stand-in. */
export type TiltTarget = Pick<
  HTMLElement,
  "addEventListener" | "removeEventListener" | "getBoundingClientRect"
> & { style: Pick<CSSStyleDeclaration, "setProperty" | "removeProperty"> };

export type TiltMedia = Pick<
  MediaQueryList,
  "matches" | "addEventListener" | "removeEventListener"
>;

type Frames = {
  request: (callback: () => void) => number;
  cancel: (handle: number) => void;
};

/**
 * Makes a frame follow the mouse while `media` (TILT_QUERY) matches, and
 * stops as soon as it no longer does. Returns the clean-up. At most one
 * style update per animation frame.
 */
export function bindTilt(
  target: TiltTarget,
  media: TiltMedia,
  frames: Frames,
): () => void {
  let pending: number | null = null;
  let pointer = { x: 0, y: 0 };
  let bound = false;

  const rest = () => {
    if (pending !== null) {
      frames.cancel(pending);
      pending = null;
    }
    target.style.removeProperty(TILT_X);
    target.style.removeProperty(TILT_Y);
  };

  const update = () => {
    pending = null;
    const tilt = tiltAt(pointer.x, pointer.y, target.getBoundingClientRect());
    target.style.setProperty(TILT_X, `${tilt.x}deg`);
    target.style.setProperty(TILT_Y, `${tilt.y}deg`);
  };

  const onMove = (event: Event) => {
    const move = event as PointerEvent;
    if (move.pointerType !== "mouse") {
      return;
    }
    pointer = { x: move.clientX, y: move.clientY };
    if (pending === null) {
      pending = frames.request(update);
    }
  };

  const bind = () => {
    if (bound) return;
    bound = true;
    target.addEventListener("pointermove", onMove);
    target.addEventListener("pointerleave", rest);
  };

  const unbind = () => {
    if (!bound) return;
    bound = false;
    target.removeEventListener("pointermove", onMove);
    target.removeEventListener("pointerleave", rest);
    rest();
  };

  const onChange = () => (media.matches ? bind() : unbind());

  media.addEventListener("change", onChange);
  onChange();

  return () => {
    media.removeEventListener("change", onChange);
    unbind();
  };
}
