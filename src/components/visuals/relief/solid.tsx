import { type CSSProperties, type ReactNode, useId } from "react";
import { cn } from "@/lib/cn";
import { FLOOR } from "../parts";

/*
 * Building blocks of the motifs in relief: a joiner's sketch in cabinet
 * projection (Kabinettprojektion). Width and height are drawn true, the
 * depth runs up to the right at 35° and shortened to half. Every part is
 * a solid with a front, a lit top and a darker side. The light comes from
 * the top left for every part: tops are lit, right sides turn away from
 * it, shadows fall to the right and to the back.
 *
 * Colors come only as token classes (fill-*, stroke-*, stop-*). The soft
 * light on the faces, the sheen of metal and the soft shadows are SVG
 * gradients (paint-* in globals.css), made of token colors at some
 * opacity over the material: no filters, nothing a tilt has to redraw.
 */

/** A point of the drawing: x to the right, y down, z away from the viewer. */
export type Point = readonly [x: number, y: number, z: number];

const DEPTH_ANGLE = (35 * Math.PI) / 180;
const DEPTH_SCALE = 0.5;
/** How far one unit of depth moves a point on the drawing, right and up. */
export const DEPTH_X = DEPTH_SCALE * Math.cos(DEPTH_ANGLE);
export const DEPTH_Y = DEPTH_SCALE * Math.sin(DEPTH_ANGLE);

/** The width of every outline, in CSS pixels at any size of the drawing. */
export const LINE = 0.6;
/** The width of grain, rings and other lines inside a face. */
const FINE = 0.5;

const round = (value: number): number => Math.round(value * 100) / 100;
/** Lines inside a face need less precision than the outlines. */
const roundFine = (value: number): number => Math.round(value * 10) / 10;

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
const length = (a: Point): number => Math.hypot(a[0], a[1], a[2]);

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

/** Numbers of a path, short: "0.5" as ".5", no space before a minus. */
const numbers = (values: readonly number[]): string =>
  values
    .map((value) => String(roundFine(value)).replace(/^(-?)0\./, "$1."))
    .reduce(
      (path, value) =>
        path === "" || value.startsWith("-")
          ? path + value
          : `${path} ${value}`,
      "",
    );

/**
 * A smooth line through the points: quadratic curves from one midpoint to
 * the next, the points themselves as control points. Fewer points than a
 * polyline and no corners at any size. The curves are written relative to
 * the point before (q), between rounded points, so the path stays short
 * and nothing drifts.
 */
const smooth = (points: readonly (readonly [number, number])[]): string => {
  const at = points.map(([x, y]) => [roundFine(x), roundFine(y)] as const);
  if (at.length < 3) {
    return `M${numbers(at[0])}l${numbers(at.slice(1).flatMap(([x, y]) => [x - at[0][0], y - at[0][1]]))}`;
  }
  let [cx, cy] = at[0];
  let path = `M${numbers(at[0])}q`;
  for (let index = 1; index < at.length - 1; index += 1) {
    const [px, py] = at[index];
    const [ex, ey] =
      index === at.length - 2
        ? at[index + 1]
        : [
            roundFine((px + at[index + 1][0]) / 2),
            roundFine((py + at[index + 1][1]) / 2),
          ];
    path += `${index > 1 ? " " : ""}${numbers([px - cx, py - cy, ex - cx, ey - cy])}`;
    [cx, cy] = [ex, ey];
  }
  return path;
};

/**
 * Woods of the workshop. The fill gives the tone, the grain tells the
 * species: Eiche (oak) with dense, wavy grain; Buche (beech) fine and
 * calm; Fichte (spruce) with sharp annual rings; Nussbaum (walnut) dark
 * and wild.
 */
export type Species = "oak" | "beech" | "spruce" | "walnut";

type Grain = {
  /** One grain line about every this many units of the drawing. */
  step: number;
  /** How far a line waves, as a share of its lane. */
  wave: number;
  line: string;
};

const SPECIES: Record<Species, Grain> = {
  oak: { step: 2.2, wave: 0.5, line: "stroke-holz-dunkel/45" },
  beech: { step: 3.4, wave: 0.2, line: "stroke-holz-dunkel/25" },
  spruce: { step: 1.9, wave: 0.35, line: "stroke-holz/80" },
  walnut: { step: 2.4, wave: 0.7, line: "stroke-graphit/30" },
};

/** The species a wood tone stands for, unless a part says otherwise. */
const speciesOf = (fill: string): Species | undefined =>
  fill === "fill-holz-hell"
    ? "beech"
    : fill === "fill-holz"
      ? "oak"
      : fill === "fill-holz-dunkel"
        ? "walnut"
        : undefined;

const GRAIN_POINTS = 5;

/**
 * Grain lines over a face: they run along `along` and are spread across
 * `across`, each with a slight wave. A line keeps inside its lane, so it
 * never leaves the face.
 */
const grainLines = (
  origin: Point,
  along: Point,
  across: Point,
  species: Species,
  seed: number,
): string[] => {
  const { step, wave } = SPECIES[species];
  const random = seeded(seed);
  const count = Math.max(1, Math.round(drawnLength(across) / step));

  return Array.from({ length: count }, (_, index) => {
    const lane = (index + 0.5 + (random() - 0.5) * 0.5) / count;
    const amplitude = (wave / count) * (0.4 + random() * 0.6);
    const waves = 0.4 + random() * 1.1;
    const phase = random() * Math.PI * 2;
    const start = random() < 0.4 ? random() * 0.25 : 0;
    const end = random() < 0.4 ? 1 - random() * 0.25 : 1;

    return smooth(
      Array.from({ length: GRAIN_POINTS + 1 }, (_, point) => {
        const t = start + ((end - start) * point) / GRAIN_POINTS;
        const v = Math.min(
          0.98,
          Math.max(
            0.02,
            lane + amplitude * Math.sin(Math.PI * 2 * waves * t + phase),
          ),
        );
        return project(plus(plus(origin, times(along, t)), times(across, v)));
      }),
    );
  });
};

/**
 * Annual rings on end grain: arcs around a pith below the face, as on the
 * end of a board sawn from the side of a log. Only the parts of a ring
 * inside the face are drawn.
 */
const endRings = (
  origin: Point,
  along: Point,
  down: Point,
  seed: number,
): string[] => {
  const random = seeded(seed);
  const width = length(along);
  const height = length(down);
  const u = times(along, 1 / width);
  const v = times(down, 1 / height);
  const pith = [width * (0.25 + random() * 0.5), height * (1.4 + random())];
  const spacing = Math.max(0.7, height / 4);
  const inset = Math.min(0.3, height / 8);
  const paths: string[] = [];

  for (
    let radius = pith[1] - height + spacing * 0.6;
    radius < pith[1] + 0.1;
    radius += spacing * (0.8 + random() * 0.4)
  ) {
    let run: (readonly [number, number])[] = [];
    const flush = () => {
      if (run.length > 2) paths.push(smooth(run));
      run = [];
    };
    for (let step = 0; step <= 32; step += 1) {
      const angle = Math.PI + (Math.PI * step) / 32;
      const pu = pith[0] + radius * Math.cos(angle);
      const pv = pith[1] + radius * Math.sin(angle);
      const inside =
        pu > inset && pu < width - inset && pv > inset && pv < height - inset;
      if (inside) {
        run.push(project(plus(plus(origin, times(u, pu)), times(v, pv))));
      } else {
        flush();
      }
    }
    flush();
  }
  return paths;
};

/** Points round a small ellipse on a face, in the units of the solid. */
const spot = (
  origin: Point,
  along: Point,
  across: Point,
  center: readonly [number, number],
  radius: readonly [number, number],
): string => {
  const u = times(along, 1 / length(along));
  const v = times(across, 1 / length(across));
  return Array.from({ length: 12 }, (_, step) => {
    const angle = (Math.PI * 2 * step) / 12;
    return project(
      plus(
        plus(origin, times(u, center[0] + radius[0] * Math.cos(angle))),
        times(v, center[1] + radius[1] * Math.sin(angle)),
      ),
    ).join(",");
  }).join(" ");
};

/**
 * Knots (Äste): a dark eye with a darker core, longer along the grain.
 * They sit away from the edges of the face.
 */
const knotSpots = (
  origin: Point,
  along: Point,
  across: Point,
  count: number,
  seed: number,
): { outer: string; inner: string }[] => {
  const random = seeded(seed + 101);
  const width = length(along);
  const height = length(across);
  return Array.from({ length: count }, () => {
    const size = Math.min(height / 5, 0.6 + random() * 0.7);
    const center = [
      width * (0.15 + random() * 0.7),
      height * (0.25 + random() * 0.5),
    ] as const;
    return {
      outer: spot(origin, along, across, center, [size * 1.7, size]),
      inner: spot(origin, along, across, center, [size * 0.8, size * 0.5]),
    };
  });
};

/** Which way a face looks: it takes the light by that. */
export type Facing = "front" | "top" | "side";

/**
 * The light and the shadows as gradients over the material. The class
 * names stand here in full, so Tailwind finds them in this file.
 */
const PAINT = {
  front: "paint-front",
  top: "paint-top",
  side: "paint-side",
  metal: "paint-metal",
  contact: "paint-contact",
  cast: "paint-cast",
  occlusion: "paint-occlusion",
  sheen: "paint-sheen",
  dust: "paint-dust",
  glow: "paint-glow",
} as const;

export type Paint = keyof typeof PAINT;

/** The class of a paint, for parts drawn in the motifs. */
export const paint = (name: Paint): string => PAINT[name];

/** Thin lines along the edges, as on a pencil drawing. */
const EDGE = "stroke-graphit/30";

type FaceProps = {
  /** The corners in order; a to b is one edge, a to d the other. */
  corners: readonly [Point, Point, Point, Point];
  /** fill-* of the material. */
  fill: string;
  facing?: Facing;
  /** End grain: cut across the fibres, darker than the face, with rings. */
  cut?: boolean;
  /** Grain parallel to the edge a to b ("ab") or a to d ("ad"). */
  grain?: "ab" | "ad";
  /** The wood; by default the one the fill stands for. */
  species?: Species;
  /** Knots on the face, for wood with grain. */
  knots?: number;
  /** Steel: a sheen instead of the light on wood. */
  metal?: boolean;
  seed?: number;
  /** Draw the outline (off for shadows and very thin parts). */
  edge?: boolean;
};

/** One flat face of a solid, with its light, grain and outline. */
export function Face({
  corners,
  fill,
  facing = "front",
  cut = false,
  grain,
  species = speciesOf(fill),
  knots = 0,
  metal = false,
  seed = 1,
  edge = true,
}: FaceProps) {
  const [a, b, , d] = corners;
  const ab = minus(b, a);
  const ad = minus(d, a);
  const points = toPoints(corners);
  const along = grain === "ab" ? ab : ad;
  const across = grain === "ab" ? ad : ab;
  const lines =
    grain && species ? grainLines(a, along, across, species, seed) : [];
  const rings = cut && species ? endRings(a, ab, ad, seed) : [];
  const spots =
    grain && species && knots > 0
      ? knotSpots(a, along, across, knots, seed)
      : [];
  const light = metal && facing === "front" ? "metal" : facing;

  return (
    <g>
      <polygon points={points} className={fill} />
      {species && (lines.length > 0 || rings.length > 0) && (
        <path
          d={[...lines, ...rings].join("")}
          className={cn("fill-none", SPECIES[species].line)}
          strokeWidth={FINE}
        />
      )}
      {spots.map((knot) => (
        <g key={knot.outer}>
          <polygon points={knot.outer} className="fill-holz-dunkel/55" />
          <polygon points={knot.inner} className="fill-graphit/45" />
        </g>
      ))}
      {cut && <polygon points={points} className="fill-graphit/15" />}
      <polygon points={points} className={cn(PAINT[light], edge && EDGE)} />
    </g>
  );
}

/**
 * Something round on a face, in the face's own plane: the cup of a
 * hinge, a bore. `at` and `r` are in units along a to b and a to d.
 */
export function FaceSpot({
  corners,
  at,
  r,
  className,
}: {
  corners: FaceProps["corners"];
  at: readonly [number, number];
  r: readonly [number, number];
  className: string;
}) {
  const [a, b, , d] = corners;
  return (
    <polygon
      points={spot(a, minus(b, a), minus(d, a), at, r)}
      className={className}
    />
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

/** A line through points of the solid: a scribed mark, a joint. */
export function Line({
  points,
  className,
}: {
  points: readonly Point[];
  className: string;
}) {
  return (
    <path
      d={`M${points.map((point) => project(point).join(" ")).join("L")}`}
      className={cn("fill-none", className)}
    />
  );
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
  /** The wood; by default the one the fill stands for. */
  species?: Species;
  /** Knots on the face the grain runs along. */
  knots?: number;
  /** Steel: a sheen on the front, a bright edge. */
  metal?: boolean;
  /** Faces to leave out where something always covers them. */
  hide?: readonly ("front" | "top" | "side")[];
  seed?: number;
};

/**
 * A solid board or block: the front, the top and the right side, the
 * three faces this projection shows. Grain runs along the board; where it
 * is cut across (end grain) the face reads darker and shows rings. The
 * edges are broken (gefast): a thin light line along the lit edges of the
 * front, a darker one along the edges that turn away from the light.
 */
export function Box({
  at,
  size,
  fill,
  grain,
  species,
  knots = 0,
  metal = false,
  hide = [],
  seed = 1,
}: BoxProps) {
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
  const shared = { fill, species, metal };
  const bevel = Math.min(0.35, w / 8, h / 8);
  const broken = !hide.includes("front") && Math.min(w, h) >= 2;

  return (
    <g>
      {!hide.includes("front") && (
        <Face
          {...shared}
          corners={front}
          cut={grain === "z"}
          grain={grain === "x" ? "ab" : grain === "y" ? "ad" : undefined}
          knots={grain === "x" || grain === "y" ? knots : 0}
          seed={seed}
        />
      )}
      {!hide.includes("top") && (
        <Face
          {...shared}
          corners={top}
          facing="top"
          cut={grain === "y"}
          grain={grain === "x" ? "ab" : grain === "z" ? "ad" : undefined}
          seed={seed + 1}
        />
      )}
      {!hide.includes("side") && (
        <Face
          {...shared}
          corners={side}
          facing="side"
          cut={grain === "x"}
          grain={grain === "z" ? "ab" : grain === "y" ? "ad" : undefined}
          seed={seed + 2}
        />
      )}
      {broken && (
        <>
          <Line
            points={[
              [x + bevel, y + h - bevel, z],
              [x + bevel, y + bevel, z],
              [x + w - bevel, y + bevel, z],
            ]}
            className={metal ? "stroke-weiss/70" : "stroke-weiss/45"}
          />
          <Line
            points={[
              [x + w - bevel, y + bevel, z],
              [x + w - bevel, y + h - bevel, z],
              [x + bevel, y + h - bevel, z],
            ]}
            className="stroke-graphit/15"
          />
        </>
      )}
    </g>
  );
}

/** A round head on a front: a screw, a rivet, a bolt, with a sheen. */
export function Screw({
  at,
  r = 0.7,
  slot = true,
  className = "fill-schiefer",
}: {
  /** The center, on the front of a part. */
  at: Point;
  r?: number;
  /** A slot across the head (off for rivets and bolts). */
  slot?: boolean;
  className?: string;
}) {
  const [cx, cy] = project(at);
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} className={className} />
      <circle cx={cx} cy={cy} r={r} className={cn(PAINT.sheen, EDGE)} />
      {slot && (
        <path
          d={`M${round(cx - r * 0.6)} ${round(cy + r * 0.35)}L${round(cx + r * 0.6)} ${round(cy - r * 0.35)}`}
          className="fill-none stroke-graphit/70"
        />
      )}
    </g>
  );
}

/**
 * A soft shadow on the floor (y), from x0 to x1 and z0 to z1: dark where
 * the part stands, fading out to the edges.
 */
export function FloorShadow({
  y,
  x: [x0, x1],
  z: [z0, z1],
  name = "contact",
}: {
  y: number;
  x: readonly [number, number];
  z: readonly [number, number];
  name?: Paint;
}) {
  return (
    <Flat
      points={[
        [x0, y, z0],
        [x1, y, z0],
        [x1, y, z1],
        [x0, y, z1],
      ]}
      className={PAINT[name]}
    />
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
 * nothing of the inside shows past the front edges. The deeper, the darker;
 * under the top the inside lies in shadow.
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
  const under = screen([
    [left, top],
    [right, top],
    [right, top + 14],
    [left, top + 14],
  ]);

  return (
    <g>
      <polygon points={back} className={fill} />
      <polygon points={back} className="fill-graphit/30" />
      <polygon points={wall} className={fill} />
      <polygon points={wall} className={PAINT.side} />
      <polygon points={floor} className={fill} />
      <polygon points={floor} className="fill-graphit/10" />
      <polygon points={under} className={PAINT.occlusion} />
    </g>
  );
}

type Stop = readonly [offset: number, color: string, opacity: number];

/**
 * The gradients of one drawing. Ids come from useId, so a motif shown
 * twice on a page keeps its own; the faces find them through custom
 * properties on the svg (paint-* in globals.css).
 */
const LINEAR: Record<
  Exclude<Paint, "contact" | "sheen" | "dust">,
  { to: readonly [number, number, number, number]; stops: readonly Stop[] }
> = {
  front: {
    to: [0, 0, 0.8, 1],
    stops: [
      [0, "stop-weiss", 0.16],
      [0.5, "stop-weiss", 0],
      [1, "stop-graphit", 0.12],
    ],
  },
  top: {
    to: [0, 1, 1, 0],
    stops: [
      [0, "stop-weiss", 0.4],
      [1, "stop-weiss", 0.16],
    ],
  },
  side: {
    to: [0, 0, 0.4, 1],
    stops: [
      [0, "stop-graphit", 0.16],
      [1, "stop-graphit", 0.34],
    ],
  },
  metal: {
    to: [0, 0, 1, 1],
    stops: [
      [0, "stop-weiss", 0.12],
      [0.3, "stop-weiss", 0.55],
      [0.45, "stop-weiss", 0.05],
      [1, "stop-graphit", 0.3],
    ],
  },
  cast: {
    to: [0, 0, 1, 0],
    stops: [
      [0, "stop-graphit", 0.18],
      [1, "stop-graphit", 0],
    ],
  },
  occlusion: {
    to: [0, 0, 0, 1],
    stops: [
      [0, "stop-graphit", 0.3],
      [1, "stop-graphit", 0],
    ],
  },
  /** The light of a lamp under a shelf on the wall below, fading downwards. */
  glow: {
    to: [0, 0, 0, 1],
    stops: [
      [0, "stop-weiss", 0.75],
      [0.35, "stop-weiss", 0.3],
      [1, "stop-weiss", 0],
    ],
  },
};

const RADIAL: Record<
  "contact" | "sheen" | "dust",
  { at: readonly [number, number, number]; stops: readonly Stop[] }
> = {
  contact: {
    at: [0.5, 0.5, 0.5],
    stops: [
      [0, "stop-graphit", 0.4],
      [0.55, "stop-graphit", 0.16],
      [1, "stop-graphit", 0],
    ],
  },
  sheen: {
    at: [0.35, 0.3, 0.75],
    stops: [
      [0, "stop-weiss", 0.8],
      [0.45, "stop-weiss", 0.1],
      [1, "stop-graphit", 0.35],
    ],
  },
  dust: {
    at: [0.5, 0.5, 0.5],
    stops: [
      [0, "stop-holz-hell", 1],
      [0.6, "stop-holz-hell", 0.75],
      [1, "stop-holz-hell", 0],
    ],
  },
};

const stopsOf = (stops: readonly Stop[]) =>
  stops.map(([offset, color, opacity]) => (
    <stop
      key={`${offset}-${color}`}
      offset={offset}
      className={color}
      stopOpacity={opacity}
    />
  ));

/** The gradients and the custom properties that point the faces to them. */
function usePaints(): { defs: ReactNode; style: CSSProperties } {
  const base = `relief${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const style: Record<string, string> = {};
  const defs = (
    <defs>
      {Object.entries(LINEAR).map(([name, { to, stops }]) => {
        style[`--relief-${name}`] = `url(#${base}-${name})`;
        return (
          <linearGradient
            key={name}
            id={`${base}-${name}`}
            x1={to[0]}
            y1={to[1]}
            x2={to[2]}
            y2={to[3]}
          >
            {stopsOf(stops)}
          </linearGradient>
        );
      })}
      {Object.entries(RADIAL).map(([name, { at, stops }]) => {
        style[`--relief-${name}`] = `url(#${base}-${name})`;
        return (
          <radialGradient
            key={name}
            id={`${base}-${name}`}
            cx={at[0]}
            cy={at[1]}
            r={at[2]}
          >
            {stopsOf(stops)}
          </radialGradient>
        );
      })}
    </defs>
  );
  return { defs, style };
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
  const { defs, style } = usePaints();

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
        className="relief-lines absolute inset-0 size-full overflow-visible"
        strokeWidth={LINE}
        style={style}
      >
        {defs}
        {children}
      </svg>
    </div>
  );
}

/**
 * The floor of the room in relief: a band along the bottom with a Feldrand
 * line at the wall and joints that run into the depth at the angle of the
 * drawing. It reaches past the frame, so a tilted scene shows no edge.
 * A skirting board in Weiß marks where the wall stands, with a soft
 * shadow on the floor in front of it.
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
        className="absolute bg-linear-to-b from-graphit/15 to-transparent"
        style={{
          left: "-10%",
          width: "120%",
          bottom: `${FLOOR - 3}%`,
          height: "3%",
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

/**
 * The corners of the room a little darker, as light falls off away from
 * the window at the top left. Over the whole scene, under nothing.
 */
export function ReliefVignette() {
  return (
    <div className="relief-vignette pointer-events-none absolute inset-0" />
  );
}
