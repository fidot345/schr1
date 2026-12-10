import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/*
 * Building blocks of the motifs. A motif is a front view (Ansicht): the
 * wall (the frame's Moos) and the floor fill the frame at any proportions,
 * the object stands on the floor with proportions of its own, the way
 * object-cover and object-contain share a photo frame. Positions are in %
 * of the parent; colors and patterns come only as token classes.
 */

/** Height of the floor band, in % of the frame. Every object stands on it. */
export const FLOOR = 14;

const pct = (value: number): string => `${value}%`;

const round = (value: number): number => Math.round(value * 100) / 100;

type StageProps = {
  /** Width over height of the object. */
  ratio: number;
  /** The most of the frame the object may take, in % of its width. */
  maxWidth: number;
  /** The most of the frame the object may take, in % of its height. */
  maxHeight: number;
  /** Horizontal center of the object, in % of the frame. */
  center?: number;
  children: ReactNode;
};

/**
 * The object, standing on the floor: as large as the frame allows within
 * maxWidth and maxHeight, always in its own proportions (the frame is a
 * size container, see visual-frame in globals.css).
 */
export function Stage({
  ratio,
  maxWidth,
  maxHeight,
  center = 50,
  children,
}: StageProps) {
  return (
    <div
      className="absolute -translate-x-1/2"
      style={{
        left: pct(center),
        bottom: pct(FLOOR),
        width: `min(${maxWidth}cqw, ${round(maxHeight * ratio)}cqh)`,
        aspectRatio: String(ratio),
      }}
    >
      {children}
    </div>
  );
}

type PartProps = {
  /** Left edge, top edge, width and height, in % of the parent. */
  x: number;
  y: number;
  w: number;
  h: number;
  className?: string;
  children?: ReactNode;
};

/** One piece of the drawing: a board, a front, a handle. */
export function Part({ x, y, w, h, className, children }: PartProps) {
  return (
    <div
      className={cn("absolute", className)}
      style={{ left: pct(x), top: pct(y), width: pct(w), height: pct(h) }}
    >
      {children}
    </div>
  );
}

/** A layer over the whole frame: daylight, a wall surface. */
export function Fill({ className }: { className: string }) {
  return <div className={cn("absolute inset-0", className)} />;
}

/**
 * Daylight on the wall: the sunlight band over the frame above the floor.
 * On the floor it would lighten the bottom edge into the page's Papier.
 */
export function Daylight() {
  return (
    <div
      className="absolute inset-x-0 top-0 sunlight"
      style={{ bottom: pct(FLOOR) }}
    />
  );
}

/**
 * The floor band along the bottom of the frame, with a Feldrand line where
 * it meets the wall. Its surface (a bg-* token, a pattern) is darker than
 * the wall and the page, so the bottom of the frame reads on Papier.
 */
export function Floor({ surface = "bg-linie" }: { surface?: string }) {
  return (
    <div
      className={cn(
        "absolute inset-x-0 bottom-0 border-t border-feldrand",
        surface,
      )}
      style={{ height: pct(FLOOR) }}
    />
  );
}

type DimensionProps = { x: number; y: number; w: number };

/**
 * A dimension line (Maßlinie) with end ticks, as on a joiner's sketch.
 * Without numbers: they would read as made-up facts. Small frames drop it.
 */
export function Dimension({ x, y, w }: DimensionProps) {
  return (
    <Part x={x} y={y} w={w} h={4} className="@max-xs:hidden">
      <div className="absolute inset-x-0 top-1/2 h-px bg-schiefer" />
      <div className="absolute inset-y-0 left-0 w-px bg-schiefer" />
      <div className="absolute inset-y-0 right-0 w-px bg-schiefer" />
    </Part>
  );
}
