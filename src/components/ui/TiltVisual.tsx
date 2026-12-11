import type { ComponentProps } from "react";
import { CodeVisual } from "@/components/ui/CodeVisual";
import { TiltFrame } from "@/components/ui/TiltFrame";

type TiltVisualProps = Omit<
  ComponentProps<typeof CodeVisual>,
  "relief" | "decorative" | "frame"
>;

/**
 * A picture drawn in code in relief that stands alone (Hero, the top of a
 * page): an image with its caption, as CodeVisual, that tilts a few
 * degrees under the mouse (TiltFrame, src/lib/tilt.ts). Import it only
 * where such a picture is on the page: it brings the few lines of the
 * tilt into that page's JavaScript. Cards use CodeVisual and keep still.
 */
export function TiltVisual(props: TiltVisualProps) {
  return <CodeVisual {...props} relief frame={TiltFrame} />;
}
