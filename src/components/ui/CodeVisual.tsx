import { useTranslations } from "next-intl";
import type { ComponentProps, ComponentType } from "react";
import { drawingPlacement, ReliefRoom } from "@/components/ui/ReliefRoom";
import { MOTIFS } from "@/components/visuals";
import { cn } from "@/lib/cn";
import { visualFile } from "@/lib/visual-files";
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
   * The large picture at the top of a page, the largest thing on its first
   * screen: its file loads first (fetchpriority high), the others when
   * they come near the screen. Without a preload hint: see the picture
   * element below.
   */
  priority?: boolean;
  /**
   * The element of a picture that stands alone. TiltVisual passes
   * TiltFrame here, so the picture tilts under the mouse. This file does
   * not import TiltFrame itself: Turbopack puts every client component a
   * page's server code imports into that page's JavaScript, rendered or
   * not, and most pictures do not tilt.
   */
  frame?: ComponentType<ComponentProps<"div">>;
  /**
   * A picture that stands next to text further down a page: the frame
   * drifts a little against the text while it crosses the window
   * (src/lib/motion.ts). The drawing moves with its room, never off its
   * floor. At rest without it.
   */
  parallax?: boolean;
};

/**
 * A picture drawn in code, AGENTS.md rule 5 and BRIEF.md "Картинки,
 * нарисованные кодом": a joiner's sketch in relief. The drawing is an SVG
 * file of the site (src/lib/visual-files.ts), made from the code in
 * src/components/visuals/ with the colors of the tokens; the room it
 * stands in (floor, daylight, darker corners) is markup in token colors
 * (ReliefRoom). Nothing from other domains, no JavaScript (the tilt of a
 * picture at the top of a page comes with TiltVisual).
 * The frame keeps the size and proportions of the photos it replaced, so
 * the layout of the pages stayed as it was. A picture that stands alone is
 * an image with its caption from messages (Visuals.<motif>) as alt text.
 */
export function CodeVisual({
  motif,
  frameClassName,
  decorative = false,
  priority = false,
  frame: Frame,
  parallax = false,
}: CodeVisualProps) {
  const t = useTranslations("Visuals");
  // The Linie border keeps the edge of the frame visible where the drawing
  // meets a page of the same light color (Papier). It sits inside the
  // frame's size, so the border does not change the layout.
  const frameClass = cn(
    "visual-frame relative overflow-hidden rounded border border-linie bg-moos",
    frameClassName,
  );
  const motion = parallax ? "parallax" : undefined;

  // Without a motif there is nothing to describe.
  if (motif === null) {
    return (
      <div aria-hidden="true" className={frameClass} data-motion={motion} />
    );
  }

  const scene = MOTIFS[motif];
  const file = visualFile(motif);
  const Alone = decorative ? "div" : (Frame ?? "div");
  const image = (
    // biome-ignore lint/performance/noImgElement: an SVG file of the site; next/image would not change it and would bring its client JavaScript to every page with a picture.
    <img
      src={file.href}
      alt={decorative ? "" : t(motif)}
      width={file.width}
      height={file.height}
      fetchPriority={priority ? "high" : undefined}
      loading={priority ? undefined : "lazy"}
      draggable={false}
      className="absolute max-w-none select-none"
      style={drawingPlacement(scene)}
    />
  );

  // The scene turns as a whole (relief-scene); the frame gives it the
  // perspective and clips it, so a tilt never reaches past the frame.
  return (
    <Alone
      aria-hidden={decorative ? "true" : undefined}
      className={cn(frameClass, "relief-frame")}
      data-motion={motion}
    >
      <div className="relief-scene absolute inset-0">
        <ReliefRoom motif={scene}>
          {/*
           * React adds a preload hint for every img of server code that is
           * not lazy, and that hint travels in the RSC payload: a prefetch
           * of the page from any other page would load this file there too.
           * React leaves out the images inside a picture element, so the
           * top picture stands in one; fetchpriority still brings it first.
           */}
          {priority ? <picture>{image}</picture> : image}
        </ReliefRoom>
      </div>
    </Alone>
  );
}
