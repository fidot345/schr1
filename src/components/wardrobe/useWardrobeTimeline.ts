import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useLenis } from "@/components/layout/SmoothScroll";
import { driveLenisWith, type FrameLoop } from "@/lib/smooth-scroll";
import { type SceneStep, stepAt } from "./steps";
import { buildTimeline, createMotion, type WardrobeMotion } from "./storyboard";

/*
 * The scroll side of the only GSAP code of the site, BRIEF.md section 4
 * "Как это устроено технически"; the storyboard itself is storyboard.ts.
 * It comes when the visitor heads for the scene (ScenePin), so GSAP is not
 * part of the first load of the home page; and it comes without three and
 * fiber, so the pin is there long before the scene (session 76).
 */
gsap.registerPlugin(useGSAP, ScrollTrigger);
// The scene does not jump when the phone hides its address bar.
ScrollTrigger.config({ ignoreMobileResize: true });
// Lenis runs on GSAP's ticker; after a stall it catches up at once.
gsap.ticker.lagSmoothing(0);

/** Pinned for three screens of scrolling on a computer, two and a half on a phone. */
const SCREENS = { desktop: "(width >= 48rem)", phone: "(width < 48rem)" };

/**
 * How long, in seconds, the timeline takes to catch up with the scroll.
 * Two smoothings run one after the other, and both stay: Lenis smooths the
 * scroll of the page, and ScrollTrigger's scrub (an expo.out tween started
 * anew on every scroll) smooths the scene on top of it, so its speed rises
 * and falls without a jump at each notch of the wheel. The brief's 0.6 is
 * a little softer at 1 (Maxon, session 62); the jerks themselves came from
 * the parts, which turned and moved too fast (storyboard.ts, parts.ts).
 */
const SCRUB = 1;

/**
 * What stays on screen: on a computer the panel with heading, scene and
 * captions, on a phone the scene with its caption (the heading goes by
 * above it).
 */
export type WardrobePins = Record<
  keyof typeof SCREENS,
  RefObject<HTMLElement | null>
>;

/** GSAP's ticker as a frame loop for Lenis, in milliseconds as Lenis counts. */
const gsapTicker: FrameLoop = (frame) => {
  const tick = (time: number) => frame(time * 1000);
  gsap.ticker.add(tick);
  return () => gsap.ticker.remove(tick);
};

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
 * The scroll drives the scene: one of `pins` stays on screen while one GSAP
 * timeline, scrubbed by ScrollTrigger, moves the returned `motion`. Every
 * update of the timeline is told to who listens (`onChange`: the scene asks
 * its canvas for a frame, frameloop "demand"), and `moving` tells the scene
 * that the next frame of the page brings another one (ScrollPace in
 * WardrobeScene.tsx). The returned object stays the same.
 * `onStep` hears the step under way when it changes; it has to stay the
 * same function (a state setter), and `pins` the same object, or the
 * timeline is built anew.
 *
 * Lenis gets GSAP's ticker as its clock and tells ScrollTrigger about each
 * scroll, the setup of the brief. useGSAP undoes the pin and the timeline
 * when the scene goes.
 */
export function useWardrobeTimeline(
  pins: WardrobePins,
  onStep: (step: SceneStep) => void,
): WardrobeTimeline {
  const [motion] = useState(createMotion);
  const lenis = useLenis();
  // Lenis as it is when the scene arrives: it comes and goes with the
  // setting "reduce motion", without a new timeline.
  const smooth = useRef(lenis);
  useEffect(() => {
    smooth.current = lenis;
  }, [lenis]);
  // The pin of the screen size in use: its tween takes the timeline to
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
      // The scene can arrive when the window is already past the start of
      // the pin: the page was opened lower down, scrolled up from below or
      // jumped over the section with the skip link. The pin adds its scroll
      // length to the page there, so the window moves on by the same length
      // and keeps showing what it showed. Only for the first pin: a later
      // one (new screen size) replaces a pin that was already there.
      let firstPin = true;

      const screens = gsap.matchMedia();
      screens.add(SCREENS, (context) => {
        const desktop = context.conditions?.desktop ?? true;
        const panel = pins[desktop ? "desktop" : "phone"].current;
        if (!panel) return;
        const passed = firstPin && panel.getBoundingClientRect().top < 0;
        firstPin = false;
        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: panel,
            pin: true,
            start: "top top",
            end: desktop ? "+=300%" : "+=250%",
            scrub: SCRUB,
          },
        });
        buildTimeline(timeline, motion);
        trigger.current = timeline.scrollTrigger ?? null;

        // ScrollTrigger measures the pin on its next refresh, and puts the
        // scroll back where it was when that is done: move on after that.
        // The refresh has just pinned the panel for the old place of the
        // window, and ScrollTrigger hears of the new one only with the
        // scroll event of the next frame: told here, it lets the panel go
        // before this frame is drawn. Left to the next frame, the panel
        // lay over the block the visitor was reading for a frame, and that
        // frame is a long one while the scene is prepared (150–250 ms in
        // Chromium, Firefox and WebKit, session 72).
        //
        // Lenis keeps its own place of the window while it glides on after
        // the wheel, does not hear a scroll of the page then, and put the
        // window back with its next frame: a visitor who wheeled past the
        // section was thrown into the pinned scene when it arrived, and
        // the block they read went 2700 px down (session 72). So Lenis is
        // told: the new height of the page, the new place of the window,
        // and to glide on from there by what was left of its way.
        const keepView = () => {
          ScrollTrigger.removeEventListener("refresh", keepView);
          const trigger = timeline.scrollTrigger;
          if (!trigger) return;
          const place = window.scrollY + trigger.end - trigger.start;
          const gliding = smooth.current;
          if (gliding) {
            const left =
              gliding.isScrolling === "smooth"
                ? gliding.targetScroll - gliding.animatedScroll
                : 0;
            gliding.resize();
            gliding.scrollTo(place, { immediate: true, force: true });
            if (left !== 0) {
              const { lerp, duration, easing } = gliding.options;
              gliding.scrollTo(place + left, {
                programmatic: false,
                lerp,
                duration,
                easing,
              });
            }
          } else {
            window.scrollTo(0, place);
          }
          ScrollTrigger.update();
        };
        if (passed) ScrollTrigger.addEventListener("refresh", keepView);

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
          ScrollTrigger.removeEventListener("refresh", keepView);
          trigger.current = null;
          tell();
        };
      });

      return () => screens.revert();
    },
    { dependencies: [motion, onStep, pins] },
  );

  useEffect(() => {
    if (!lenis) return;
    const stopUpdates = lenis.on("scroll", ScrollTrigger.update);
    const giveBack = driveLenisWith(lenis, gsapTicker);

    return () => {
      giveBack();
      stopUpdates();
    };
  }, [lenis]);

  return useMemo(
    () => ({ motion, moving, onChange }),
    [motion, moving, onChange],
  );
}
