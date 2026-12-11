import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { FLOOR } from "../parts";

/*
 * Building blocks of the motifs in relief: a joiner's sketch in cabinet
 * projection (Kabinettprojektion). Width and height are drawn true, the
 * depth runs up to the right at 35° and shortened to half. Every part is
 * a solid with a front, a lit top and a darker side; shadows are flat
 * shapes in Graphit. Colors come only as token classes (fill-*, stroke-*),
 * the numbers are the geometry of the drawing.
 */

/** A point of the drawing: x to the right, y down, z away from the viewer. */
export type Point = readonly [x: number, y: number, z: number];

const DEPTH_ANGLE = (35 * Math.PI) / 180;
const DEPTH_SCALE = 0.5;
/** How far one unit of depth moves a point on the drawing, right and up. */
export const DEPTH_X = DEPTH_SCALE * Math.cos(DEPTH_ANGLE);
export const DEPTH_Y = DEPTH_SCALE * Math.sin(DEPTH_ANGLE);

const round = (value: number): number => Math.round(value * 100) / 100;

/** Where a point of the solid lands on the drawing. */
export const project = ([x, y, z]: Point): readonly [number, number] => [
  round(x + z * DEPTH_X),
  round(y - z * DEPTH_Y),
];

/** The points attribute of a polygon through these points. */
export const toPoints = (points: readonly Point[]): string =>
  points.map((point) => project(point).join(",")).join(" ");

const plus = (a: Point, b: Point): Point => [
  a[0] + b[0],
  a[1] + b[1],
  a[2] + b[2],
];
const minus = (a: Point, b: Point): Point => [
  a[0] - b[0],
  a[1] - b[1],
  a[2] - b[2],
];
const times = (a: Point, k: number): Point => [a[0] * k, a[1] * k, a[2] * k];

/** Length of a direction as it is drawn. */
const drawnLength = (vector: Point): number => {
  const [x, y] = project(vector);
  return Math.hypot(x, y);
};

/**
 * The same numbers on every render, on the server and in tests: a small
 * seeded generator (mulberry32) for the wobble of the grain.
 */
const seeded = (seed: number) => {
  let state = seed >>> 0;
  return (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let next = Math.imul(state ^ (state >>> 15), 1 | state);
    next = (next + Math.imul(next ^ (next >>> 7), 61 | next)) ^ next;
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
};

/** One grain line about every this many units of the drawing. */
const GRAIN_STEP = 2.8;
const GRAIN_SEGMENTS = 10;

/**
 * Grain lines over a face: they run along `along` and are spread across
 * `across`, each with a slight wave. A line keeps inside its lane, so it
 * never leaves the face.
 */
const grainLines = (
  origin: Point,
  along: Point,
  across: Point,
  seed: number,
): string[] => {
  const random = seeded(seed);
  const count = Math.max(1, Math.round(drawnLength(across) / GRAIN_STEP));

  return Array.from({ length: count }, (_, index) => {
    const lane = (index + 0.5 + (random() - 0.5) * 0.5) / count;
    const wave = (0.3 / count) * random();
    const waves = 0.4 + random() * 1.1;
    const phase = random() * Math.PI * 2;
    const start = random() < 0.4 ? random() * 0.25 : 0;
    const end = random() < 0.4 ? 1 - random() * 0.25 : 1;

    const points = Array.from({ length: GRAIN_SEGMENTS + 1 }, (_, step) => {
      const t = start + ((end - start) * step) / GRAIN_SEGMENTS;
      const v = lane + wave * Math.sin(Math.PI * 2 * waves * t + phase);
      return project(plus(plus(origin, times(along, t)), times(across, v)));
    });
    return `M${points.map((point) => point.join(" ")).join("L")}`;
  });
};

/** Light on a face: tops take the daylight, sides turn away from it. */
type Shade = "top" | "side" | "end" | "deep" | "none";

const SHADE: Record<Shade, string> = {
  top: "fill-weiss/30",
  side: "fill-graphit/25",
  /* End grain: the cut across the fibres reads darker than the face. */
  end: "fill-graphit/15",
  deep: "fill-graphit/40",
  none: "fill-none",
};

/** Grain on dark wood is drawn darker still, on everything else in Holz dunkel. */
const grainClass = (fill: string): string =>
  fill === "fill-holz-dunkel"
    ? "fill-none stroke-graphit/30"
    : "fill-none stroke-holz-dunkel/40";

/** Thin lines along the edges, as on a pencil drawing. */
const EDGE = "stroke-graphit/30";

type FaceProps = {
  /** The corners in order; a to b is one edge, a to d the other. */
  corners: readonly [Point, Point, Point, Point];
  /** fill-* of the material. */
  fill: string;
  shade?: Shade;
  /** Grain parallel to the edge a to b ("ab") or a to d ("ad"). */
  grain?: "ab" | "ad";
  seed?: number;
  /** Draw the outline (off for shadows and very thin parts). */
  edge?: boolean;
};

/** One flat face of a solid, with its light, grain and outline. */
export function Face({
  corners,
  fill,
  shade = "none",
  grain,
  seed = 1,
  edge = true,
}: FaceProps) {
  const [a, b, , d] = corners;
  const ab = minus(b, a);
  const ad = minus(d, a);
  const points = toPoints(corners);
  const lines =
    grain === "ab"
      ? grainLines(a, ab, ad, seed)
      : grain === "ad"
        ? grainLines(a, ad, ab, seed)
        : [];

  return (
    <g>
      <polygon points={points} className={fill} />
      {lines.map((line) => (
        <path
          key={line}
          d={line}
          className={grainClass(fill)}
          strokeWidth={0.6}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      <polygon
        points={points}
        className={cn(SHADE[shade], edge && EDGE)}
        strokeWidth={edge ? 0.6 : undefined}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </g>
  );
}

/** A flat shape without outline: a shadow, a cut, a hole. */
export function Flat({
  points,
  className,
}: {
  points: readonly Point[];
  className: string;
}) {
  return <polygon points={toPoints(points)} className={className} />;
}

type BoxProps = {
  /** The front top left corner. */
  at: Point;
  /** Width (x), height (y) and depth (z). */
  size: readonly [number, number, number];
  /** fill-* of the material. */
  fill: string;
  /** Direction of the grain, for wood: "x" across, "y" upright, "z" into the depth. */
  grain?: "x" | "y" | "z";
  /** Faces to leave out where something always covers them. */
  hide?: readonly ("front" | "top" | "side")[];
  seed?: number;
};

/**
 * A solid board or block: the front, the top and the right side, the
 * three faces this projection shows. Grain runs along the board; where it
 * is cut across (end grain) the face reads darker.
 */
export function Box({ at, size, fill, grain, hide = [], seed = 1 }: BoxProps) {
  const [x, y, z] = at;
  const [w, h, d] = size;
  const front: FaceProps["corners"] = [
    [x, y, z],
    [x + w, y, z],
    [x + w, y + h, z],
    [x, y + h, z],
  ];
  const top: FaceProps["corners"] = [
    [x, y, z],
    [x + w, y, z],
    [x + w, y, z + d],
    [x, y, z + d],
  ];
  const side: FaceProps["corners"] = [
    [x + w, y, z],
    [x + w, y, z + d],
    [x + w, y + h, z + d],
    [x + w, y + h, z],
  ];
  const wood = grain !== undefined;

  return (
    <g>
      {!hide.includes("front") && (
        <Face
          corners={front}
          fill={fill}
          shade={grain === "z" ? "end" : "none"}
          grain={grain === "x" ? "ab" : grain === "y" ? "ad" : undefined}
          seed={seed}
        />
      )}
      {!hide.includes("top") && (
        <Face
          corners={top}
          fill={fill}
          shade={wood && grain === "y" ? "end" : "top"}
          grain={grain === "x" ? "ab" : grain === "z" ? "ad" : undefined}
          seed={seed + 1}
        />
      )}
      {!hide.includes("side") && (
        <Face
          corners={side}
          fill={fill}
          shade={wood && grain === "x" ? "deep" : "side"}
          grain={grain === "z" ? "ab" : grain === "y" ? "ad" : undefined}
          seed={seed + 2}
        />
      )}
    </g>
  );
}

type RecessProps = {
  /** The opening in the front plane (z = 0): left, top, right, bottom. */
  opening: readonly [number, number, number, number];
  /** How deep it goes. */
  depth: number;
  /** fill-* of the inside. */
  fill: string;
};

/**
 * The inside of an open compartment, as seen through its opening: the back
 * panel, the left wall and the bottom. Each face is cut to the opening, so
 * nothing of the inside shows past the front edges. The deeper, the darker.
 */
export function Recess({ opening, depth, fill }: RecessProps) {
  const [left, top, right, bottom] = opening;
  const dx = depth * DEPTH_X;
  const dy = depth * DEPTH_Y;
  const screen = (points: readonly (readonly [number, number])[]): string =>
    points.map(([px, py]) => `${round(px)},${round(py)}`).join(" ");

  const back = screen([
    [left + dx, top],
    [right, top],
    [right, bottom - dy],
    [left + dx, bottom - dy],
  ]);
  const wall = screen([
    [left, top],
    [left + dx, top],
    [left + dx, bottom - dy],
    [left, bottom],
  ]);
  const floor = screen([
    [left, bottom],
    [right, bottom],
    [right, bottom - dy],
    [left + dx, bottom - dy],
  ]);

  return (
    <g>
      <polygon points={back} className={fill} />
      <polygon points={back} className="fill-graphit/35" />
      <polygon points={wall} className={fill} />
      <polygon points={wall} className="fill-graphit/20" />
      <polygon points={floor} className={fill} />
      <polygon points={floor} className="fill-graphit/10" />
    </g>
  );
}

type ReliefStageProps = {
  /** Width and height of the drawing (the viewBox). */
  size: readonly [number, number];
  /** The most of the frame the drawing may take, in % of its width. */
  maxWidth: number;
  /** The most of the frame the drawing may take, in % of its height. */
  maxHeight: number;
  /**
   * Height of the wall line (where the floor meets the wall behind the
   * object) above the bottom edge of the drawing, in its units. It is put
   * on the floor line of the frame, so the object stands in the room.
   */
  wallLine: number;
  /** Horizontal center of the drawing, in % of the frame. */
  center?: number;
  children: ReactNode;
};

/**
 * The drawing in relief, as large as the frame allows within maxWidth and
 * maxHeight, always in its own proportions (the frame is a size
 * container). It stands nearer than the wall (relief-near), so a tilt of
 * the scene moves it against the wall a little.
 */
export function ReliefStage({
  size,
  maxWidth,
  maxHeight,
  wallLine,
  center = 50,
  children,
}: ReliefStageProps) {
  const [width, height] = size;
  const ratio = width / height;
  const drawnHeight = `min(${round(maxWidth / ratio)}cqw, ${maxHeight}cqh)`;

  return (
    <div
      className="relief-near absolute -translate-x-1/2"
      style={{
        left: `${center}%`,
        bottom: `calc(${FLOOR}% - ${round(wallLine / height)} * ${drawnHeight})`,
        width: `min(${maxWidth}cqw, ${round(maxHeight * ratio)}cqh)`,
        aspectRatio: String(round(ratio)),
      }}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        aria-hidden="true"
        focusable="false"
        className="absolute inset-0 size-full overflow-visible"
      >
        {children}
      </svg>
    </div>
  );
}

/**
 * The floor of the room in relief: a band along the bottom with a Feldrand
 * line at the wall and joints that run into the depth at the angle of the
 * drawing. It reaches past the frame, so a tilted scene shows no edge.
 * A skirting board in Weiß marks where the wall stands.
 */
export function ReliefFloor({ surface }: { surface: string }) {
  return (
    <>
      <div
        className={cn("absolute border-t border-feldrand", surface)}
        style={{
          left: "-10%",
          width: "120%",
          bottom: "-10%",
          height: `${FLOOR + 10}%`,
        }}
      />
      <div
        className="absolute border-t border-linie bg-weiss"
        style={{
          left: "-10%",
          width: "120%",
          bottom: `${FLOOR}%`,
          height: "1.5%",
        }}
      />
    </>
  );
}
