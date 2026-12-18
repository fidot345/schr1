import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";
import type { SceneStepItem } from "@/lib/content";

/** What the section says, from messages: the page hands it over as text. */
export type SceneLabels = {
  /** "Vom Brett zum Schrank" */
  title: string;
  /** The sentence under the title. */
  intro: string;
  /** "Animation überspringen" */
  skip: string;
  /** "Schritt 1 von 6" for each step, in order. */
  position: string[];
};

/** "01" to "06": the number of a step. */
const numberOf = (index: number) => String(index + 1).padStart(2, "0");

type SceneCaptionsProps = {
  /** The six steps, from "Zuschnitt" to "Fertig". */
  steps: SceneStepItem[];
  /** The current step, counted from 1; none in the still picture. */
  activeStep?: number;
  /**
   * In the pinned panel: on a phone only the current caption shows (the
   * others are for screen readers), and a low window shows the text of the
   * current step only.
   */
  pinned?: boolean;
  className?: string;
};

/**
 * The captions of the scene as a numbered list between thin lines: the
 * number, the step's name and its text. The current step is ink with a
 * Tannengrün number, the others Schiefer; it also has aria-current. A
 * caption without a name shows only its text.
 */
export function SceneCaptions({
  steps,
  activeStep,
  pinned = false,
  className,
}: SceneCaptionsProps) {
  return (
    <ol className={className}>
      {steps.map((step, index) => {
        const active = index + 1 === activeStep;

        return (
          <li
            key={step.id}
            aria-current={active ? "step" : undefined}
            className={cn(
              "soft-colors grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-2 gap-y-1 border-t border-linie py-3.5 last:border-b",
              active ? "text-graphit" : "text-schiefer",
              pinned && "max-md:border-0 max-md:py-0",
              pinned && !active && "max-md:sr-only",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "soft-colors text-label tabular-nums",
                active && "text-tannengruen",
              )}
            >
              {numberOf(index)}
            </span>
            {step.title ? <p className="text-label">{step.title}</p> : null}
            {/* A step with a name shows only that on a low screen, unless it is the current one. */}
            <p
              className={cn(
                "col-start-2 text-small",
                pinned && !active && step.title && "low-screen:sr-only",
              )}
            >
              {step.text}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

type SceneScaleProps = {
  /** The current step, counted from 1. */
  activeStep: number;
  /** How many steps there are. */
  total: number;
  /** "Schritt 2 von 6" */
  label: string | undefined;
  className?: string;
};

/**
 * The dimension line of the scene (the Maßlinie of the look): as many
 * parts as the scene has steps, filled up to the current one, with its
 * number in front and "Schritt 2 von 6" behind. Decoration for the eye:
 * the list of captions says the same to a screen reader (aria-current).
 */
export function SceneScale({
  activeStep,
  total,
  label,
  className,
}: SceneScaleProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("flex items-center gap-4 text-schiefer", className)}
    >
      <span className="text-label text-graphit tabular-nums">
        {numberOf(activeStep - 1)}
      </span>
      <span
        className="scene-scale flex-1"
        style={
          {
            "--parts": total,
            "--done": activeStep / total,
          } as CSSProperties
        }
      >
        <i />
      </span>
      {label ? <span className="text-small max-sm:hidden">{label}</span> : null}
    </div>
  );
}
