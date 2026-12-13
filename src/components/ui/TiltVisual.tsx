import type { ComponentProps } from "react";
import { CodeVisual } from "@/components/ui/CodeVisual";
import { TiltFrame } from "@/components/ui/TiltFrame";

type TiltVisualProps = Omit<
  ComponentProps<typeof CodeVisual>,
  "decorative" | "frame" | "priority"
>;

/**
 * The large picture drawn in code at the top of a page (Hero, the top of a
 * service, a project, /ueber-uns, /karriere): an image with its caption, as
 * CodeVisual, that tilts a few degrees under the mouse (TiltFrame,
 * src/lib/tilt.ts). It is the largest thing on the first screen, so its
 * file loads first (priority). Import it only where such a picture is on
 * the page: it brings the few lines of the tilt into that page's
 * JavaScript. Cards and the other pictures use CodeVisual and keep still.
 */
export function TiltVisual(props: TiltVisualProps) {
  return <CodeVisual {...props} frame={TiltFrame} priority />;
}
