"use client";

import { type ComponentProps, useEffect, useRef } from "react";
import { bindTilt, TILT_QUERY } from "@/lib/tilt";

/**
 * The frame of a picture drawn in code in relief that tilts a few degrees
 * under the mouse (src/lib/tilt.ts). It renders the same element as the
 * still frame, with the same role and caption, so the server markup does
 * not change. Without a mouse, on touch and with reduced motion it binds
 * nothing and the picture stays at rest. Only TiltVisual uses it, for a
 * picture that stands alone: cards keep still (BRIEF.md, "Движение").
 */
export function TiltFrame({ children, ...props }: ComponentProps<"div">) {
  const frame = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = frame.current;
    if (!element) {
      return;
    }
    return bindTilt(element, window.matchMedia(TILT_QUERY), {
      request: (callback) => window.requestAnimationFrame(callback),
      cancel: (handle) => window.cancelAnimationFrame(handle),
    });
  }, []);

  return (
    <div ref={frame} {...props}>
      {children}
    </div>
  );
}
