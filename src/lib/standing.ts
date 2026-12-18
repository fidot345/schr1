/*
 * "The page stands": no scroll for a moment (session 76).
 *
 * What is heavy and can wait — the code of the 3D scene, its canvas, its
 * shaders, its wood on the way to the graphics card — is done only while
 * the page stands. A step of 15 to 70 ms in the middle of a glide is a
 * frame the display shows twice, and the eye sees it; the same step while
 * nothing moves is seen by nobody.
 *
 * Under Lenis and under the browser's own scroll alike a moving page sends
 * scroll events, with every frame or, at the slow end of a glide, every
 * few frames. So the page stands once none has come for STAND
 * milliseconds: after one notch of the wheel Lenis glides for about a
 * second, and the page stands a moment after that.
 */

/** Without a scroll event for this long, the page stands. In ms. */
export const STAND = 150;

/** What the watch works with; tests pass stand-ins. */
export type StandingParts = {
  /** The window: it hears every scroll of the page. */
  target: Pick<Window, "addEventListener">;
  /** The clock, in ms. */
  now: () => number;
  /** Runs `run` after `ms` milliseconds. */
  later: (run: () => void, ms: number) => void;
};

/**
 * Watches the scroll of the page from now on and returns `standing`: a
 * promise that resolves once the page stands, at once if it does already.
 * Until the first STAND milliseconds have passed, the page counts as
 * moving: what happened before the watch began is not known.
 */
export function watchStanding(parts: StandingParts): () => Promise<void> {
  const { target, now, later } = parts;
  let moved = now();
  target.addEventListener(
    "scroll",
    () => {
      moved = now();
    },
    { passive: true, capture: true },
  );

  return () =>
    new Promise((resolve) => {
      const look = () => {
        const left = STAND - (now() - moved);
        if (left <= 0) resolve();
        else later(look, left);
      };
      look();
    });
}

let watch: (() => Promise<void>) | undefined;

/**
 * Resolves once the page stands. The first call starts the watch, which
 * then stays for the life of the page: one listener that notes a time.
 */
export function standing(): Promise<void> {
  watch ??= watchStanding({
    target: window,
    now: () => performance.now(),
    later: (run, ms) => {
      setTimeout(run, ms);
    },
  });
  return watch();
}
