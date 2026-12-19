import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { type RefObject, useCallback, useMemo, useRef, useState } from "react";
import { type SceneStep, stepAt } from "./steps";
import { buildTimeline, createMotion, type WardrobeMotion } from "./storyboard";

/*
 * The scroll side of the only GSAP code of the site, BRIEF.md section 4
 * "Как это устроено технически"; the storyboard itself is storyboard.ts.
 * It comes when the visitor heads for the scene (ScenePin), so GSAP is not
 * part of the first load of the home page; and it comes without three and
 * fiber, so the timeline is there long before the scene (session 76). The
 * pin itself is CSS (position: sticky, globals.css), there from the first
 * paint: this only follows the scroll (session 77).
 */
gsap.registerPlugin(useGSAP, ScrollTrigger);
// The scene does not jump when the phone hides its address bar.
ScrollTrigger.config({ ignoreMobileResize: true });
// After a stall the scrub catches up with the scroll at once, instead of
// trailing behind it as if the stall had not been.
gsap.ticker.lagSmoothing(0);

/** Held for three screens of scrolling on a computer, two and a half on a phone (globals.css). */
const SCREENS = { desktop: "(width >= 48rem)", phone: "(width < 48rem)" };

/**
 * How long, in seconds, the timeline takes to catch up with the scroll.
 * The browser smooths the scroll of the page (session 77: no Lenis), and
 * ScrollTrigger's scrub (an expo.out tween started anew on every scroll)
 * smooths the scene on top of it, so its speed rises and falls without a
 * jump at each notch of the wheel. The brief's 0.6 is
 * a little softer at 1 (Maxon, session 62); the jerks themselves came from
 * the parts, which turned and moved too fast (storyboard.ts, parts.ts).
 */
const SCRUB = 1;

/**
 * What stays on screen (`pin`): on a computer the panel with heading,
 * scene and captions, on a phone the scene with its caption (the heading
 * goes by above it). And the empty run after it (`run`), over which the
 * browser holds it.
 */
export type WardrobePins = Record<
  keyof typeof SCREENS,
  {
    pin: RefObject<HTMLElement | null>;
    run: RefObject<HTMLElement | null>;
  }
>;

/** What the scene gets from the scroll. */
export type WardrobeTimeline = {
  /** Everything the timeline moves; the scene reads it on every frame. */
  motion: WardrobeMotion;
  /**
   * Whether the timeline is still catching up with the scroll (SCRUB): it
   * moves again in the next frame of the page. Stays the same function.
   */
  moving: () => boolean;
  /**
   * Tells `changed` whenever the timeline has moved `motion`, until the
   * returned function is called. The scene asks its canvas for a frame
   * then. Stays the same function.
   */
  onChange: (changed: () => void) => () => void;
};

/**
 * The scroll drives the scene: while the browser holds one of `pins` on
 * screen, one GSAP timeline, scrubbed by ScrollTrigger, moves the returned
 * `motion`. Every
 * update of the timeline is told to who listens (`onChange`: the scene asks
 * its canvas for a frame, frameloop "demand"), and `moving` tells the scene
 * that the next frame of the page brings another one (ScrollPace in
 * WardrobeScene.tsx). The returned object stays the same.
 * `onStep` hears the step under way when it changes; it has to stay the
 * same function (a state setter), and `pins` the same object, or the
 * timeline is built anew.
 *
 * ScrollTrigger hears the scroll of the page itself. useGSAP undoes the
 * timeline when the scene goes.
 */
export function useWardrobeTimeline(
  pins: WardrobePins,
  onStep: (step: SceneStep) => void,
): WardrobeTimeline {
  const [motion] = useState(createMotion);
  // The trigger of the screen size in use: its tween takes the timeline to
  // where the scroll is.
  const trigger = useRef<ScrollTrigger | null>(null);
  const moving = useCallback(
    () => trigger.current?.getTween()?.isActive() ?? false,
    [],
  );
  // Who hears that the timeline has moved: the scene, once it is there.
  const listeners = useRef(new Set<() => void>());
  const onChange = useCallback((changed: () => void) => {
    const heard = listeners.current;
    heard.add(changed);
    return () => {
      heard.delete(changed);
    };
  }, []);

  useGSAP(
    () => {
      const screens = gsap.matchMedia();
      screens.add(SCREENS, (context) => {
        const desktop = context.conditions?.desktop ?? true;
        const { pin, run } = pins[desktop ? "desktop" : "phone"];
        const held = pin.current;
        const runway = run.current;
        if (!held || !runway) return;
        // The browser holds the panel from the moment its top meets the top
        // of the window, the run's top a panel's height below that, until
        // the page has run on by the length of the run. A sticky panel is
        // no trigger: measured while held, it would say the window's top.
        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: runway,
            start: () => `top ${held.offsetHeight}px`,
            end: () => `+=${runway.offsetHeight}`,
            scrub: SCRUB,
          },
        });
        buildTimeline(timeline, motion);
        trigger.current = timeline.scrollTrigger ?? null;

        // Reported anew for each screen size: the step of the new timeline.
        let shown: SceneStep | null = null;
        const report = () => {
          const step = stepAt(timeline.progress());
          if (step !== shown) {
            shown = step;
            onStep(step);
          }
        };
        const tell = () => {
          for (const changed of listeners.current) changed();
        };
        timeline.eventCallback("onUpdate", () => {
          tell();
          report();
        });
        report();

        // A new screen size starts from a fresh timeline: draw what it shows.
        return () => {
          trigger.current = null;
          tell();
        };
      });

      return () => screens.revert();
    },
    { dependencies: [motion, onStep, pins] },
  );

  return useMemo(
    () => ({ motion, moving, onChange }),
    [motion, moving, onChange],
  );
}
