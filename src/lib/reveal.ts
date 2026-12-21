import { REDUCED_MOTION_QUERY } from "@/lib/reduced-motion";

/*
 * Blocks that appear as they scroll into view, AGENTS.md rule 13 and
 * BRIEF.md "Движение": data-motion "reveal", "lines" and "open", and each
 * child of "stagger" and "each" (src/lib/motion.ts).
 *
 * A block appears once and then stays as it is: the script only says where
 * a block stands (data-motion-state), the look and every setting are in
 * globals.css ("Motion on a page").
 * - In the window as the script starts, or above it: the block stands,
 *   seen at once. So does every block without the script.
 * - Below the window: it waits there, not seen ("waiting"), and appears
 *   when it comes into the window ("appearing"). Once it has appeared the
 *   state is taken off, and nothing can play again or fade it.
 * - Passed in one jump (the End key, a link further down): it stands when
 *   the visitor scrolls back, without appearing.
 * - With the keyboard in it, it is seen in full at once.
 *
 * One frame a few milliseconds longer than its neighbours can upset the
 * delivery of frames (session 74, under the scroll of a script; the
 * browser's own scroll since session 77 is less touchy). So the blocks that come into the window together do not all start in one
 * frame: a few per frame, and one photograph at most (STARTS, OPENINGS).
 * What an opening needs is there before: the layers of a waiting block are
 * made when it comes within a screen of the window (SOON, globals.css,
 * will-change), not for every block of the page at once (session 77,
 * docs/review-s76.md П8), and the lines of a heading are counted when the
 * block is marked, not in a frame of the scroll.
 *
 * A browser that lacks any part of this (:focus-visible, the list of an
 * element's animations) gets no script at all: every block stands.
 */

/** The blocks that appear on their own. */
const BLOCKS =
  '[data-motion="reveal"], [data-motion="lines"], [data-motion="open"], [data-motion="stagger"] > *, [data-motion="each"] > *';

/** A heading whose lines rise, and the words in it (ui/Words.tsx). */
const LINES = '[data-motion="lines"]';
const WORD = ".word";

/** A block with a photograph (ui/Photo.tsx): it stands, what follows it appears (decision 17). */
const OPEN = '[data-motion="open"]';

/** How many blocks start to appear in one frame, and how many photographs. */
export const STARTS = 2;
export const OPENINGS = 1;

/** The place of a block among those that came in with it, for its delay. */
const INDEX = "--motion-index";
/** No row is longer: later blocks start with the fourth. */
const LAST_INDEX = 3;

/** Where a block stands, for the rules in globals.css. */
const STATE = "data-motion-state";
const WAITING = "waiting";
const APPEARING = "appearing";

/**
 * On a waiting block within a screen below the window: it gets its layers
 * now (globals.css), so its appearance starts without new work in a frame
 * of the scroll. Further down a block has none: layers for every block of
 * a page cost the graphics card memory and bought no frame (session 77).
 */
export const SOON = "data-motion-soon";
/** One screen below the window. */
const SOON_MARGIN = "0px 0px 100% 0px";

/** The keyframes a block, or a part of it, appears with, globals.css. */
const KEYFRAMES = new Set([
  "motion-reveal",
  "motion-rise",
  "motion-open",
  "motion-follow",
]);

/** Whether the keyboard is in `block`. */
const hasKeyboard = (block: Element): boolean =>
  block.matches(":focus-visible") ||
  block.querySelector(":focus-visible") !== null;

/**
 * Gives each word of a heading the number of its line (--row), so the
 * words of a line rise together. All the places are read first and written
 * after, so the browser lays the page out once.
 */
function numberLines(headings: readonly Element[]): void {
  const rows: [HTMLElement, number][] = [];
  for (const heading of headings) {
    let row = -1;
    let top = Number.NaN;
    for (const word of heading.querySelectorAll<HTMLElement>(WORD)) {
      if (word.offsetTop !== top) {
        top = word.offsetTop;
        row += 1;
      }
      if (word.firstElementChild instanceof HTMLElement) {
        rows.push([word.firstElementChild, row]);
      }
    }
  }
  for (const [inner, row] of rows) {
    inner.style.setProperty("--row", String(row));
  }
}

/**
 * The window with everything above it: a block is reached once its top is
 * above the bottom of the window, also when a jump took the page past it
 * without ever showing it. No page is as tall as this margin.
 */
const REACHED = "1000000px 0px 0px 0px";

/**
 * Lets the blocks of the document appear as they scroll into view, also
 * those that come later (another page of the site, a part that arrives
 * after the first). Returns how to stop; every block stands then.
 */
export function watchReveals(): () => void {
  if (
    !CSS.supports("selector(:focus-visible)") ||
    typeof Element.prototype.getAnimations !== "function"
  ) {
    return () => {};
  }
  const reducedMotion = window.matchMedia(REDUCED_MOTION_QUERY);
  const known = new WeakSet<Element>();

  const stand = (block: Element) => {
    soon.unobserve(block);
    block.removeAttribute(SOON);
    block.removeAttribute(STATE);
    if (block instanceof HTMLElement) block.style.removeProperty(INDEX);
  };

  /**
   * The blocks that start in one frame. First each gets its state, then
   * each is asked for its animations: the first question makes the browser
   * work out the styles, once for all of them. Asked one by one, it would
   * do so for every block, in a frame of the scroll (session 74).
   */
  const appear = (blocks: readonly Element[]) => {
    const playing = blocks.filter((block) => {
      // Nothing to play: the rules are off, or the block must be seen now.
      if (reducedMotion.matches || hasKeyboard(block)) {
        stand(block);
        return false;
      }
      block.setAttribute(STATE, APPEARING);
      return true;
    });
    for (const block of playing) {
      // Asking for its animations makes the browser start those the rules
      // give the block and its parts. All ended or cut short (the block
      // hidden meanwhile), the block stands; so it does at once when no
      // rule gave it one (in print).
      const appearing = block
        .getAnimations({ subtree: true })
        .filter(
          (animation) =>
            animation instanceof CSSAnimation &&
            KEYFRAMES.has(animation.animationName),
        );
      if (appearing.length === 0) {
        stand(block);
        continue;
      }
      const done = () => stand(block);
      Promise.allSettled(appearing.map(({ finished }) => finished)).then(done);
    }
  };

  /*
   * The blocks that wait for their frame, in the order they came in. Each
   * frame starts the first few of them, with one photograph at most. A
   * block keeps the place it came in at (INDEX) for its delay, so a row
   * still appears one after the other.
   */
  let queue: Element[] = [];
  let frame = 0;
  const startSome = () => {
    frame = 0;
    const now: Element[] = [];
    const later: Element[] = [];
    let openings = 0;
    for (const block of queue) {
      const opens = block.matches(OPEN);
      if (now.length < STARTS && (!opens || openings < OPENINGS)) {
        now.push(block);
        if (opens) openings += 1;
      } else {
        later.push(block);
      }
    }
    queue = later;
    appear(now);
    if (queue.length > 0) frame = requestAnimationFrame(startSome);
  };
  const enqueue = (blocks: readonly Element[]) => {
    blocks.forEach((block, index) => {
      if (index > 0 && block instanceof HTMLElement) {
        block.style.setProperty(INDEX, String(Math.min(index, LAST_INDEX)));
      }
      queue.push(block);
    });
    if (queue.length > 0 && frame === 0) startSome();
  };

  // Within a screen of the window, a waiting block gets its layers.
  const soon = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting || target.getAttribute(STATE) !== WAITING) continue;
        soon.unobserve(target);
        target.setAttribute(SOON, "");
      }
    },
    { rootMargin: SOON_MARGIN },
  );

  const reached = new IntersectionObserver(
    (entries) => {
      // The headings that start to wait: their lines are counted now,
      // while they stand as the page laid them out, and not later in a
      // frame of the scroll.
      numberLines(
        entries
          .filter(
            ({ target, isIntersecting }) =>
              !isIntersecting &&
              !target.hasAttribute(STATE) &&
              target.matches(LINES),
          )
          .map(({ target }) => target),
      );
      const arrived: Element[] = [];
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        if (!isIntersecting) {
          // Below the window (or not shown at all) the first time it is seen.
          if (!target.hasAttribute(STATE)) {
            target.setAttribute(STATE, WAITING);
            soon.observe(target);
          }
          continue;
        }
        reached.unobserve(target);
        if (target.getAttribute(STATE) !== WAITING) continue;
        if (boundingClientRect.bottom > 0) arrived.push(target);
        else stand(target);
      }
      enqueue(arrived);
    },
    { rootMargin: REACHED },
  );

  const watch = (root: Document | Element) => {
    const blocks = [...root.querySelectorAll(BLOCKS)];
    if (root instanceof Element && root.matches(BLOCKS)) blocks.push(root);
    for (const block of blocks) {
      if (known.has(block)) continue;
      known.add(block);
      reached.observe(block);
    }
  };

  const added = new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node instanceof Element) watch(node);
      }
    }
  });

  // The keyboard in a block that waits or appears: seen in full, for good.
  const onFocus = (event: FocusEvent) => {
    if (!(event.target instanceof Element)) return;
    if (!event.target.matches(":focus-visible")) return;
    for (
      let block = event.target.closest(`[${STATE}]`);
      block;
      block = block.parentElement?.closest(`[${STATE}]`) ?? null
    ) {
      stand(block);
    }
  };

  // A window of another width breaks the lines anew: the headings that
  // still wait are counted again, once the resizing has stopped.
  let resized: ReturnType<typeof setTimeout> | undefined;
  const onResize = () => {
    clearTimeout(resized);
    resized = setTimeout(() => {
      numberLines([
        ...document.querySelectorAll(`${LINES}[${STATE}="${WAITING}"]`),
      ]);
    }, 200);
  };

  watch(document);
  added.observe(document.body, { childList: true, subtree: true });
  document.addEventListener("focusin", onFocus);
  window.addEventListener("resize", onResize, { passive: true });

  return () => {
    reached.disconnect();
    soon.disconnect();
    added.disconnect();
    document.removeEventListener("focusin", onFocus);
    window.removeEventListener("resize", onResize);
    clearTimeout(resized);
    cancelAnimationFrame(frame);
    frame = 0;
    queue = [];
    for (const block of document.querySelectorAll(`[${STATE}]`)) stand(block);
  };
}
