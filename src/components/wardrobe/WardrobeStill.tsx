import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { TextLink } from "@/components/ui/TextLink";
import type { SceneStepItem } from "@/lib/content";
import { SceneCaptions, type SceneLabels } from "./SceneCaptions";

/** The id of the heading that names the section. */
export const SCENE_HEADING = "szene-titel";

export type WardrobeStillProps = {
  /** The last frame of the scene as a picture (WardrobePicture frame="last"), filling its box. */
  picture: ReactNode;
  /** The six steps, from "Zuschnitt" to "Fertig", from the captions in the admin panel. */
  steps: SceneStepItem[];
  /** The button after the last step, "Projekt anfragen", from the admin panel. */
  buttonLabel: string;
  /** The heading, the intro and the skip link, from messages. */
  labels: SceneLabels;
  /** The current step, counted from 1. It is marked; none without it. */
  activeStep?: number;
  /** The id of the heading; another one where the scene's panel has the same heading. */
  headingId?: string;
};

/**
 * "Vom Brett zum Schrank" as a still picture: the last frame of the scene
 * itself, the finished wardrobe (WardrobePicture), in the scene's frame, all six captions as a list and
 * the button to the request form. This is the fallback of BRIEF.md section
 * 4 ("Запасной вариант"): WardrobeSection shows it instead of the 3D scene
 * while the system asks to reduce motion, where the browser has no WebGL 2
 * or draws it without a graphics card and, through <noscript>, without
 * JavaScript. Nothing is pinned; the heading has the size it has beside
 * the scene (scene-title). The link that skips the section stands in
 * the corner of the frame from md, as in the scene, and comes first when
 * read.
 */
export function WardrobeStill({
  picture,
  steps,
  buttonLabel,
  labels,
  activeStep,
  headingId = SCENE_HEADING,
}: WardrobeStillProps) {
  return (
    <Section labelledBy={headingId}>
      <Container className="grid gap-x-gap gap-y-8 md:grid-cols-[3fr_2fr] lg:grid-cols-[8fr_4fr] lg:gap-x-20">
        <TextLink
          href="#projekte"
          arrow="down"
          className="justify-self-start md:z-10 md:col-start-1 md:row-start-1 md:mx-5 md:my-2 md:self-start md:justify-self-end"
        >
          {labels.skip}
        </TextLink>
        <div
          data-scene-picture
          className="relative h-72 min-w-0 border border-linie bg-papier md:col-start-1 md:row-span-2 md:row-start-1 md:h-160"
        >
          {picture}
        </div>
        <div className="min-w-0 md:col-start-2 md:row-span-2 md:row-start-1 md:self-center">
          <SectionHeading
            id={headingId}
            title={labels.title}
            intro={labels.intro}
            titleClassName="scene-title"
          />
          <SceneCaptions
            steps={steps}
            activeStep={activeStep}
            className="mt-8"
          />
          <ButtonLink href="/anfrage" className="mt-8 w-full md:w-auto" arrow>
            {buttonLabel}
          </ButtonLink>
        </div>
      </Container>
    </Section>
  );
}
