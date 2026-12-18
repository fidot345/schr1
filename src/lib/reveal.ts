import { REDUCED_MOTION_QUERY } from "@/lib/smooth-scroll";

/*
 * Blocks that appear as they scroll into view, AGENTS.md rule 13 and
 * BRIEF.md "Движение": data-motion "reveal" and each child of "stagger" and
 * "each" (src/lib/motion.ts).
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
 * A browser that lacks any part of this (:focus-visible, the list of an
 * element's animations) gets no script at all: every block stands.
 */

/** The blocks that appear on their own. */
const BLOCKS =
  '[data-motion="reveal"], [data-motion="stagger"] > *, [data-motion="each"] > *';

/** Where a block stands, for the rules in globals.css. */
const STATE = "data-motion-state";
const WAITING = "waiting";
const APPEARING = "appearing";

/** The keyframes a block appears with, globals.css. */
const KEYFRAMES = "motion-reveal";

/** Whether the keyboard is in `block`. */
const hasKeyboard = (block: Element): boolean =>
  block.matches(":focus-visible") ||
  block.querySelector(":focus-visible") !== null;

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

  const stand = (block: Element) => block.removeAttribute(STATE);

  /**
   * The blocks that came into the window together. First each gets its
   * state, then each is asked for its animation: the first question makes
   * the browser work out the styles, once for all of them. Asked one by
   * one, it would do so for every block of a row, in a frame of the scroll
   * (session 74).
   */
  const appear = (blocks: Element[]) => {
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
      // Asking for its animations makes the browser start the one the
      // rule gives it. Ended or cut short (the block hidden meanwhile),
      // the block stands; so it does at once when no rule gave it one (in
      // print).
      const appearing = block
        .getAnimations()
        .find(
          (animation) =>
            animation instanceof CSSAnimation &&
            animation.animationName === KEYFRAMES,
        );
      if (!appearing) {
        stand(block);
        continue;
      }
      const done = () => stand(block);
      appearing.finished.then(done, done);
    }
  };

  const reached = new IntersectionObserver(
    (entries) => {
      const arrived: Element[] = [];
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        if (!isIntersecting) {
          // Below the window (or not shown at all) the first time it is seen.
          if (!target.hasAttribute(STATE)) target.setAttribute(STATE, WAITING);
          continue;
        }
        reached.unobserve(target);
        if (target.getAttribute(STATE) !== WAITING) continue;
        if (boundingClientRect.bottom > 0) arrived.push(target);
        else stand(target);
      }
      appear(arrived);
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

  watch(document);
  added.observe(document.body, { childList: true, subtree: true });
  document.addEventListener("focusin", onFocus);

  return () => {
    reached.disconnect();
    added.disconnect();
    document.removeEventListener("focusin", onFocus);
    for (const block of document.querySelectorAll(`[${STATE}]`)) stand(block);
  };
}
