import { useTranslations } from "next-intl";
import type { ComponentProps, ComponentType } from "react";
import { MOTIFS } from "@/components/visuals";
import { RELIEF_MOTIFS } from "@/components/visuals/relief";
import { cn } from "@/lib/cn";
import type { VisualMotif } from "@/lib/visuals";

type CodeVisualProps = {
  /**
   * What the picture shows: a key from src/lib/visuals.ts. Null (a key this
   * code does not draw) leaves the empty frame of the same size.
   */
  motif: VisualMotif | null;
  /** Proportions and size of the frame: "aspect-4/3", "h-80 md:h-130". */
  frameClassName: string;
  /**
   * In a card whose heading already names the picture: hidden from
   * assistive technology, so the card's link keeps a short name.
   */
  decorative?: boolean;
  /**
   * Draw the motif in relief, if it has a drawing in relief
   * (src/components/visuals/relief/). Off by default: the relief motifs
   * are shown on /dev/ui until the pages switch them on.
   */
  relief?: boolean;
  /**
   * The element of a picture in relief that stands alone. TiltVisual
   * passes TiltFrame here, so the picture tilts under the mouse. This
   * file does not import TiltFrame itself: Turbopack puts every client
   * component a page's server code imports into that page's JavaScript,
   * rendered or not, and most pages show no picture that tilts.
   */
  frame?: ComponentType<ComponentProps<"div">>;
};

/**
 * A picture drawn in code, AGENTS.md rule 5 and
 * docs/css-visuals-analysis.md, 3.1: a front view in the "Werkzeichnung"
 * style, made of elements with token colors and the patterns from
 * globals.css. No image file, no JavaScript, nothing from other domains
 * (the tilt of a picture in relief comes with TiltVisual).
 * The frame keeps the size and proportions of the photos it replaced, so
 * the layout of the pages stayed as it was. A picture that stands alone is an image
 * for screen readers, with its caption from messages (Visuals.<motif>).
 */
export function CodeVisual({
  motif,
  frameClassName,
  decorative = false,
  relief = false,
  frame: Frame,
}: CodeVisualProps) {
  const t = useTranslations("Visuals");
  // The Linie border keeps the edge of the frame visible where the drawing
  // meets a page of the same light color (Papier). It sits inside the
  // frame's size, so the border does not change the layout.
  const frameClass = cn(
    "visual-frame relative overflow-hidden rounded border border-linie bg-moos",
    frameClassName,
  );

  // Without a motif there is nothing to describe.
  if (motif === null) {
    return <div aria-hidden="true" className={frameClass} />;
  }

  const Relief = relief ? RELIEF_MOTIFS[motif] : undefined;

  if (Relief) {
    // The scene turns as a whole (relief-scene); the frame gives it the
    // perspective and clips it, so a tilt never reaches past the frame.
    const scene = (
      <div className="relief-scene absolute inset-0">
        <Relief />
      </div>
    );
    const reliefFrame = cn(frameClass, "relief-frame");

    if (decorative) {
      return (
        <div aria-hidden="true" className={reliefFrame}>
          {scene}
        </div>
      );
    }
    const Alone = Frame ?? "div";
    return (
      <Alone role="img" aria-label={t(motif)} className={reliefFrame}>
        {scene}
      </Alone>
    );
  }

  const Motif = MOTIFS[motif];

  if (decorative) {
    return (
      <div aria-hidden="true" className={frameClass}>
        <Motif />
      </div>
    );
  }

  return (
    <div role="img" aria-label={t(motif)} className={frameClass}>
      <Motif />
    </div>
  );
}
