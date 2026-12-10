import { useTranslations } from "next-intl";
import { MOTIFS } from "@/components/visuals";
import { cn } from "@/lib/cn";
import type { VisualMotif } from "@/lib/visuals";

type CodeVisualProps = {
  /**
   * What the picture shows: a key from src/lib/visuals.ts. Null (no motif
   * chosen in the admin panel) leaves the empty frame, as CmsImage does
   * without a photo.
   */
  motif: VisualMotif | null;
  /** Proportions and size of the frame, as for CmsImage: "aspect-4/3", "h-80 md:h-130". */
  frameClassName: string;
  /**
   * In a card whose heading already names the picture: hidden from
   * assistive technology, so the card's link keeps a short name.
   */
  decorative?: boolean;
};

/**
 * A picture drawn in code instead of a photo, AGENTS.md rule 5 and
 * docs/css-visuals-analysis.md, 3.1: a front view in the "Werkzeichnung"
 * style, made of elements with token colors and the patterns from
 * globals.css. No image file, no JavaScript, nothing from other domains.
 * The frame is the same as CmsImage's, so a page swaps one for the other
 * without changing its layout. A picture that stands alone is an image
 * for screen readers, with its caption from messages (Visuals.<motif>).
 */
export function CodeVisual({
  motif,
  frameClassName,
  decorative = false,
}: CodeVisualProps) {
  const t = useTranslations("Visuals");
  // The Linie border keeps the edge of the frame visible where the drawing
  // meets a page of the same light color (Papier). It sits inside the
  // frame's size, so swapping CmsImage for CodeVisual keeps the layout.
  const frame = cn(
    "visual-frame relative overflow-hidden rounded border border-linie bg-moos",
    frameClassName,
  );

  // Without a motif there is nothing to describe.
  if (motif === null) {
    return <div aria-hidden="true" className={frame} />;
  }

  const Motif = MOTIFS[motif];

  if (decorative) {
    return (
      <div aria-hidden="true" className={frame}>
        <Motif />
      </div>
    );
  }

  return (
    <div role="img" aria-label={t(motif)} className={frame}>
      <Motif />
    </div>
  );
}
