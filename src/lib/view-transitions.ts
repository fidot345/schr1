/*
 * Changes of page (decision 15, session 79): a soft change of the whole
 * page (PageChange), and a photo that flows from its card into the first
 * screen of the page the card leads to (SharedPhoto). React starts them
 * for the links of the site — a navigation of the router is a transition —
 * and the browser draws them (View Transitions). By the link back above a
 * project's title the photo flows back into its card (decision 16, session
 * 80): React pairs the two only when both are in the window, so a card
 * below the first window of the list takes no part and the page just
 * changes. Only transform and
 * opacity, at most 400 ms (globals.css, "Changes of page"); none with
 * reduced motion, none in a browser without View Transitions, none for
 * the back and forward buttons of the browser (React leaves its history
 * alone).
 */

/**
 * How long the photo of a card takes to land in its page, in ms: the
 * token --motion-morph of globals.css (tests/unit/view-transitions.test.ts
 * holds them equal).
 */
export const MORPH_MS = 400;

/** The curve of the morph, --motion-ease: fast away, slowing down towards its end. */
export const MORPH_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/** The name a project's photo carries from its card to its page. */
export const projectPhotoName = (slug: string) => `projekt-${slug}`;

/** The name a service's photo carries from its card to its page. */
export const servicePhotoName = (slug: string) => `leistung-${slug}`;

/** What of a pseudo-element of a view transition the morph works with. */
export type MorphPart = {
  animate: (
    keyframes: Keyframe[],
    options: KeyframeAnimationOptions,
  ) => Pick<Animation, "cancel">;
  getAnimations: () => Pick<Animation, "cancel" | "effect">[];
  getComputedStyle: () => Pick<CSSStyleDeclaration, "width" | "transform">;
};

/** An effect that says its keyframes: the browser's animation of a group. */
const hasKeyframes = (
  effect: AnimationEffect | null | undefined,
): effect is KeyframeEffect => effect != null && "getKeyframes" in effect;

/**
 * The browser's morph of a shared element changes the width and the
 * height of its group on the way, which lays its pictures out anew in
 * every frame. This one moves and scales it instead: it cancels the
 * browser's animation of the group, leaves the group in the place and the
 * size it lands in, and carries it there from the place of the card by a
 * transform alone — scaled to the card's width from its top left corner
 * (transform-origin 0 0, globals.css). The two pictures inside fill the
 * group (object-fit: cover) and cross over meanwhile, so the photo of the
 * card grows into the large one without being stretched. Returns what
 * stops it, for React; nothing with reduced motion, where no group moves.
 */
export function morphByTransform(
  instance: { group: MorphPart },
  reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches,
): (() => void) | undefined {
  if (reduced) return;
  const { group } = instance;
  const own = group.getAnimations()[0];
  const effect = own?.effect;
  const start = hasKeyframes(effect) ? effect.getKeyframes()[0] : undefined;
  const fromWidth = Number.parseFloat(String(start?.width ?? ""));
  const fromTransform = String(start?.transform ?? "");
  if (!own || !(fromWidth > 0) || !fromTransform) return;

  own.cancel();
  const landed = group.getComputedStyle();
  const toWidth = Number.parseFloat(landed.width);
  if (!(toWidth > 0)) return;
  const toTransform = landed.transform || "none";
  const scale = fromWidth / toWidth;

  const motion = group.animate(
    [
      { transform: `${fromTransform} scale(${scale})` },
      { transform: toTransform },
    ],
    { duration: MORPH_MS, easing: MORPH_EASE, fill: "both" },
  );
  return () => motion.cancel();
}
