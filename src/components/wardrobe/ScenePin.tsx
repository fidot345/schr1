import { useEffect } from "react";
import type { SceneStep } from "./steps";
import {
  useWardrobeTimeline,
  type WardrobePins,
  type WardrobeTimeline,
} from "./useWardrobeTimeline";

/*
 * The pin of the scene and its timeline, without the scene (session 76).
 *
 * GSAP and ScrollTrigger are a small part of the scene's code, and making
 * the pin is a few milliseconds; three, the canvas and the shaders are
 * most of it and wait until the page stands (WardrobeSection). So the pin
 * comes as soon as the visitor heads for the section, as it always did:
 * whoever scrolls into the section without a pause finds it pinned, with
 * the picture of the scene and the captions of the steps, and the scene
 * takes the place of the picture at the first pause, at the step the
 * scroll has reached. With the pin left to that pause, the window was
 * already past its start by then, and the story began at its end.
 */

export type ScenePinProps = {
  /** What stays on screen, on a computer and on a phone. */
  pins: WardrobePins;
  /** Hears the step under way when it changes; has to stay the same function. */
  onStep: (step: SceneStep) => void;
  /** Gets the timeline once the pin is there, and null when it goes. Has to stay the same function. */
  onTimeline: (timeline: WardrobeTimeline | null) => void;
};

export default function ScenePin({ pins, onStep, onTimeline }: ScenePinProps) {
  const timeline = useWardrobeTimeline(pins, onStep);

  useEffect(() => {
    onTimeline(timeline);
    return () => onTimeline(null);
  }, [timeline, onTimeline]);

  return null;
}
