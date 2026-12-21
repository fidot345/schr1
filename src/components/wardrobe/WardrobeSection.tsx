"use client";

/*
 * Client component: the pinned 3D scene needs the reduced-motion setting,
 * WebGL and the scroll position, which exist only in the browser. The
 * server renders the panel with the first frame of the scene as a picture
 * in place of the scene. Its texts come as props, so no messages travel to
 * the browser for it.
 */

import dynamic from "next/dynamic";
import {
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { TextLink } from "@/components/ui/TextLink";
import { cn } from "@/lib/cn";
import type { SceneStepItem } from "@/lib/content";
import { labChoice } from "@/lib/perf-lab";
import { REDUCED_MOTION_QUERY } from "@/lib/reduced-motion";
import { standing } from "@/lib/standing";
import { type Graphics, graphicsOf, hasWebGL1 } from "./graphics";
import { SceneCaptions, type SceneLabels, SceneScale } from "./SceneCaptions";
import {
  reportFailure,
  reportReducedMotion,
  reportSoftwareRendering,
  SceneBoundary,
  type SceneFailure,
} from "./scene-failure";
import { type SceneStep, STEP_RANGES } from "./steps";
import type { WardrobeTimeline } from "./useWardrobeTimeline";
import { SCENE_HEADING, WardrobeStill } from "./WardrobeStill";

/** GSAP and ScrollTrigger, the timeline: loaded when the visitor heads for the section. The pin is CSS. */
const ScenePin = dynamic(() => import("./ScenePin"), { ssr: false });
/** three, fiber and drei: fetched and run only once the page stands (useStart). */
const sceneCode = () => import("./WardrobeScene");
const WardrobeScene = dynamic(sceneCode, { ssr: false });

/** The step of the finished wardrobe, where the button comes. */
const LAST_STEP = STEP_RANGES.length;

/** One screen above and below the window, BRIEF.md "Загрузка". */
const NEAR = "100% 0px";

const subscribeToReducedMotion = (onChange: () => void) => {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
const motionAllowed = () => !window.matchMedia(REDUCED_MOTION_QUERY).matches;

let asked: Graphics | undefined;
/**
 * What draws WebGL in this browser (graphics.ts): a graphics card draws
 * the scene. Asked once, when it is needed, and before the 3D code is
 * fetched.
 */
const graphicsNow = (): Graphics => {
  asked ??= graphicsOf();
  return asked;
};
const noSubscription = () => () => {};
/** Before hydration and on the server: the scene is expected. */
const expected = () => true;
/** Until the visitor heads for the scene, too: nothing is asked before. */
const cardExpected = (): Graphics => "card";

/** Whether any of `element` is in the window. */
const onScreen = (element: HTMLElement | null): boolean => {
  const box = element?.getBoundingClientRect();
  return box !== undefined && box.bottom > 0 && box.top < window.innerHeight;
};

/**
 * Whether the visitor is heading for `element`, BRIEF.md "Загрузка": the
 * page has been scrolled and the element is within one screen of the
 * window, or the element stands in the window itself. Stays true.
 *
 * Being near is not enough. On a computer the panel starts less than a
 * screen below the first one, so the 3D code used to load, build the scene
 * and draw it while the page opened, before anybody had asked for it: two
 * seconds of a busy main thread on a device without a graphics card
 * (docs/upgrade-brief.md, defect 1). A page opened further down (a link to
 * a part of it, the browser bringing back the old position) counts as
 * scrolled. A page put back to its top does not: coming from another page
 * of the site, the router scrolls to the top of this one, and that is no
 * visitor heading for the section.
 */
function useApproach(element: RefObject<HTMLElement | null>): boolean {
  const [heading, setHeading] = useState(false);

  useEffect(() => {
    const target = element.current;
    if (heading || !target) return;
    let near = false;
    const decide = () => {
      if (near && window.scrollY > 0) setHeading(true);
    };
    const nearby = new IntersectionObserver(
      (entries) => {
        near = entries[entries.length - 1]?.isIntersecting ?? false;
        decide();
      },
      { rootMargin: NEAR },
    );
    const inWindow = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) setHeading(true);
    });
    nearby.observe(target);
    inWindow.observe(target);
    window.addEventListener("scroll", decide, { passive: true });
    return () => {
      nearby.disconnect();
      inWindow.disconnect();
      window.removeEventListener("scroll", decide);
    };
  }, [element, heading]);

  return heading;
}

/**
 * Whether the scene may start: the visitor heads for it and it will be
 * shown (`heading`), and the page stands (src/lib/standing.ts). Running the 3D code for the first
 * time and putting the canvas with its WebGL context into the page are 50
 * to 70 ms each, and in the middle of a glide each was a frame shown twice
 * (session 76). So the code is asked for at the first pause of the scroll,
 * where it is run as it comes, and the scene starts at a pause too: the
 * same one, or the next if the visitor has scrolled on while the code was
 * on its way. Until then the picture of the scene stands in its place,
 * held by the pin like the scene. Stays true.
 *
 * Code that did not come starts the scene all the same: the lazy
 * component asks again and tells the boundary what it got.
 */
function useStart(heading: boolean): boolean {
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (!heading || started) return;
    // The lab: no scene at all, or the old way, at once.
    const { scene } = labChoice();
    if (scene === "off") return;
    let gone = false;
    const wait = async () => {
      if (scene === "once") return;
      await standing();
      await sceneCode().catch(() => {});
      await standing();
    };
    wait().then(() => {
      if (!gone) setStarted(true);
    });
    return () => {
      gone = true;
    };
  }, [heading, started]);

  return started;
}

export type WardrobeSectionProps = {
  /**
   * The first frame of the scene as a picture (WardrobePicture), rendered
   * on the server, so it adds no JavaScript here. It fills its box.
   */
  picture: ReactNode;
  /**
   * The last frame of the scene, the finished wardrobe (WardrobePicture
   * frame="last"): the still picture where the scene is not shown.
   */
  still: ReactNode;
  /** The heading, the intro, the skip link and "Schritt 1 von 6", from messages. */
  labels: SceneLabels;
  /** The six steps, from "Zuschnitt" to "Fertig", from the captions in the admin panel. */
  steps: SceneStepItem[];
  /** The button of the last step, "Projekt anfragen", from the admin panel. */
  buttonLabel: string;
};

/**
 * "Vom Brett zum Schrank", BRIEF.md section 4, steps 1, 3, 4 and 5 of
 * stage 5: the scene in oak, light and shadow, pinned while the scroll
 * builds the wardrobe. On a computer the whole panel stays on screen, the
 * captions next to the scene as a numbered list with the current step
 * marked. On a phone the heading goes by above, and the scene stays on
 * screen with the current caption under it, BRIEF.md "Как ведёт себя": so
 * the scene takes most of the height and the wardrobe most of the width
 * (Maxon, session 37). There the other captions are for screen readers
 * only. The pin is CSS, there from the first paint (session 77); the
 * timeline comes once the visitor heads for the section (useApproach,
 * ScenePin), the scene itself once the page stands (useStart).
 * The first frame of the scene as a picture (WardrobePicture) stands in
 * for the scene until it has drawn that frame itself, and while a lost
 * WebGL context waits for the scene to be built anew.
 *
 * The scene stands in a frame of its own: a thin line around it on the
 * paper the scene is lit on, the link that skips the section in its upper
 * corner (from md; on a phone above the heading), the button to the
 * request form in its lower corner once the wardrobe is finished (step 6),
 * and under it the dimension line with the current step (SceneScale).
 *
 * A window too low for all six captions in full (low-screen in globals.css)
 * shows the text of the current step only, the others by their name.
 *
 * With reduced motion it is the still picture (WardrobeStill) with the
 * last frame of the scene, the finished wardrobe, and so it is
 * in a browser that draws WebGL without a graphics card (graphics.ts): a
 * few frames a second there, each holding up the page. Both are settings,
 * not failures: the console gets a note, no warning, and the 3D code is
 * never fetched. The still picture also comes for good once the scene
 * gives up: no WebGL 2, no context or the context
 * lost even after building the scene anew, lighter, three times
 * (WardrobeScene), its code or textures not loaded, an error while
 * drawing. Each failure leaves a warning with its code on the console.
 * Without JavaScript the same picture comes from <noscript> and the panel
 * is hidden. The skip link comes first when read and leads to the
 * projects.
 */
export function WardrobeSection({
  picture,
  still,
  steps,
  buttonLabel,
  labels,
}: WardrobeSectionProps) {
  const panel = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const deskRun = useRef<HTMLDivElement>(null);
  const phoneRun = useRef<HTMLDivElement>(null);
  const pins = useMemo(
    () => ({
      desktop: { pin: panel, run: deskRun },
      phone: { pin: stage, run: phoneRun },
    }),
    [],
  );
  const heading = useApproach(panel);
  const [timeline, setTimeline] = useState<WardrobeTimeline | null>(null);
  const [activeStep, setActiveStep] = useState<SceneStep>(1);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const onLost = useCallback(() => setReady(false), []);

  const motion = useSyncExternalStore(
    subscribeToReducedMotion,
    motionAllowed,
    expected,
  );
  // Asked as soon as the visitor heads for the section, a screen before
  // it: the still picture is another layout, and takes the place of the
  // panel while that is still below the window. And before the timeline.
  const graphics = useSyncExternalStore(
    noSubscription,
    heading ? graphicsNow : cardExpected,
    cardExpected,
  );

  useEffect(() => {
    if (!motion) reportReducedMotion();
  }, [motion]);

  useEffect(() => {
    if (graphics === "software") reportSoftwareRendering();
    if (graphics !== "none") return;
    reportFailure(
      "no-webgl2",
      hasWebGL1()
        ? "WebGL 1 is there, but three.js draws with WebGL 2 only."
        : "No WebGL at all.",
    );
  }, [graphics]);

  // A failure while the panel is on screen: the still picture takes the
  // place of the panel in view. Without the pin the page is shorter, and
  // the window would land further down. Above the window, the browser's
  // scroll anchoring keeps what is in view.
  const [failure, setFailure] = useState<SceneFailure | null>(null);
  const failedInView = useRef(false);
  // The 3D code only where the scene is shown: never with reduced motion,
  // without a graphics card or after a failure (useStart fetches it).
  const near = useStart(
    heading && motion && graphics === "card" && failure === null,
  );
  const fail = useCallback((reason: SceneFailure, cause?: unknown) => {
    reportFailure(reason, cause);
    failedInView.current = onScreen(panel.current);
    setFailure(reason);
  }, []);
  const onSceneError = useCallback(
    (error: unknown) => fail("scene-error", error),
    [fail],
  );

  useLayoutEffect(() => {
    if (!failure || !failedInView.current) return;
    failedInView.current = false;
    const still = document.getElementById(SCENE_HEADING)?.closest("section");
    if (!still) return;
    // Its top just under the sticky header.
    const header =
      document.querySelector<HTMLElement>("body > header")?.offsetHeight ?? 0;
    window.scrollTo({
      top: still.getBoundingClientRect().top + window.scrollY - header,
      behavior: "instant",
    });
  }, [failure]);

  if (!motion || graphics !== "card" || failure) {
    return (
      <WardrobeStill
        picture={still}
        steps={steps}
        buttonLabel={buttonLabel}
        labels={labels}
      />
    );
  }

  const finished = activeStep === LAST_STEP;

  return (
    <>
      {/* Only the server renders this; React leaves the inside of <noscript> alone. */}
      <noscript>
        <WardrobeStill
          picture={still}
          steps={steps}
          buttonLabel={buttonLabel}
          labels={labels}
          headingId={`${SCENE_HEADING}-bild`}
        />
      </noscript>
      <Section labelledBy={SCENE_HEADING} className="noscript:hidden">
        {/*
          On a computer this panel stays at the top of the window (pinned:
          sticky, over the run after it), the space of the sticky header kept
          empty.
        */}
        <div
          ref={panel}
          data-scene-pin="desktop"
          className="md:h-svh md:pt-(--header-height)"
        >
          {/*
            On a computer the captions take the height they need and the heading
            the rest, so the last step stays on screen: the heading has a size
            of its own for that (scene-title, two lines in this column). The skip link and the
            button share the cell of the scene: one in its upper corner, the
            other in its lower one, so the button follows the captions when read.
          */}
          <Container className="md:grid md:h-full md:grid-cols-[3fr_2fr] md:grid-rows-[1fr_auto] md:gap-x-gap md:gap-y-8 md:py-10 lg:grid-cols-[8fr_4fr] lg:gap-x-20">
            <TextLink
              href="#projekte"
              arrow="down"
              className="md:z-10 md:col-start-1 md:row-start-1 md:mx-5 md:my-2 md:self-start md:justify-self-end"
            >
              {labels.skip}
            </TextLink>
            <SectionHeading
              id={SCENE_HEADING}
              title={labels.title}
              intro={labels.intro}
              titleClassName="scene-title"
              className="max-md:mt-4 md:col-start-2 md:row-start-1 md:self-end"
            />
            {/*
              On a phone the scene and its caption stay at the top of the window
              (pinned), between the sticky header and the action bar; the scene
              takes what the caption leaves: at least half of a screen 640 px
              high, so the gaps are the small ones here. On a computer the two
              wrappers fall away and their parts take their cells in the panel.
            */}
            <div
              ref={stage}
              data-scene-pin="phone"
              className="h-svh pt-(--header-height) pb-(--action-bar-height) md:contents"
            >
              <div className="grid h-full grid-rows-[minmax(0,1fr)_auto] gap-3 py-3 md:contents">
                {/* row-span sets all of grid-row: the start is given again after it. */}
                <div className="col-start-1 row-start-1 grid min-h-0 grid-rows-[minmax(0,1fr)_auto] gap-3 md:row-span-2 md:row-start-1 md:gap-4">
                  <div
                    data-scene-frame
                    className="relative min-h-0 border border-linie bg-papier"
                  >
                    {ready ? null : (
                      <div data-scene-picture className="absolute inset-0">
                        {picture}
                      </div>
                    )}
                    {/*
                      Not shown until the scene has drawn its first frame: a
                      browser without a graphics card copies every frame of a
                      canvas it shows back to the page and waits for it, and
                      the first frames are the heaviest (prepare.ts).
                    */}
                    {heading ? (
                      <SceneBoundary onError={onSceneError}>
                        <ScenePin
                          pins={pins}
                          onStep={setActiveStep}
                          onTimeline={setTimeline}
                        />
                      </SceneBoundary>
                    ) : null}
                    {near && timeline ? (
                      <div
                        className={cn(
                          "absolute inset-0",
                          !ready && "invisible",
                        )}
                      >
                        <SceneBoundary onError={onSceneError}>
                          <WardrobeScene
                            timeline={timeline}
                            onReady={onReady}
                            onLost={onLost}
                            onFailure={fail}
                          />
                        </SceneBoundary>
                      </div>
                    ) : null}
                  </div>
                  <SceneScale
                    activeStep={activeStep}
                    total={steps.length}
                    label={labels.position[activeStep - 1]}
                  />
                </div>
                <SceneCaptions
                  steps={steps}
                  activeStep={activeStep}
                  pinned
                  className="row-start-2 max-md:min-h-24 md:col-start-2 md:self-start"
                />
                {/* Hidden until the wardrobe is finished: then it can be seen, read and focused. */}
                <ButtonLink
                  href="/anfrage"
                  size="header"
                  arrow
                  className={cn(
                    "relative z-10 col-start-1 row-start-1 mx-5 mt-5 mb-15 self-end justify-self-end md:row-start-2",
                    !finished && "invisible",
                  )}
                >
                  {buttonLabel}
                </ButtonLink>
              </div>
            </div>
            {/* On a phone the page runs on under the held scene. */}
            <div ref={phoneRun} data-scene-run="phone" aria-hidden="true" />
          </Container>
        </div>
        {/* On a computer the page runs on under the held panel. */}
        <div ref={deskRun} data-scene-run="desktop" aria-hidden="true" />
      </Section>
    </>
  );
}
