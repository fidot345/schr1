import {
  Box,
  DEPTH_X,
  DEPTH_Y,
  Face,
  Flat,
  FloorShadow,
  Line,
  type Motif,
  type Point,
  paint,
  project,
  rect,
  Screw,
  Soft,
} from "./solid";
import { Leaf } from "./things";

/** The parts of the drawing, in its units. */
function Drawing() {
  return (
    <>
      <Tiles />
      <Mirror />
      <Towels />
      <Vanity />
      <Basin />
      <Tap />
      <OnTheTop />
    </>
  );
}

/** The drawing, 150 x 130 units: 1.5 cm a unit. */
const VIEW = [150, 130] as const;
/** The floor below the front of the vanity (z = 0); the wall behind it. */
const FLOOR_Y = 124;
const WALL = 32;
const WALL_LINE = VIEW[1] - (FLOOR_Y - WALL * DEPTH_Y);

/** How far past the drawing the tiles go, for wide frames and a tilt. */
const FAR_LEFT = -260;
const FAR_RIGHT = 400;
const TILE = [12, 8] as const;
/** The tiles end at this height, under a rail of oak; paint above. */
const TILED = 40;

/** The vanity: it hangs on the wall, the floor below stays free. */
const LEFT = 14;
const RIGHT = 100;
const TOP = 68;
const THICK = 3;
const BOTTOM = 98;
const JOINT = 0.7;
const FRONT = 1.6;
/** How far the right drawer stands open. */
const OPEN = 13;
const MIDDLE = (LEFT + RIGHT) / 2;

/**
 * The tiled wall: white tiles laid in bond (Läuferverband), their joints as
 * one line, an oak rail along the top.
 */
function Tiles() {
  const [w, h] = TILE;
  const [x0, yTop] = project([FAR_LEFT, TILED, WALL]);
  const [x1, yFloor] = project([FAR_RIGHT, FLOOR_Y, WALL]);
  const rows = Math.ceil((yFloor - yTop) / h);
  const at = (value: number) => Math.round(value * 10) / 10;
  const joints = Array.from({ length: rows }, (_, row) => {
    const y = yFloor - (row + 1) * h;
    const top = Math.max(y, yTop);
    const start = x0 + (row % 2 ? w / 2 : w);
    const high = at(y + h - top);
    // One joint and the step to the next, over and over: it packs well.
    const upright = `v${high}m${w}-${high}`.repeat(
      Math.floor((x1 - start) / w),
    );
    return `M${at(x0)} ${at(top)}H${at(x1)}M${at(start)} ${at(top)}${upright}`;
  }).join("");
  return (
    <g>
      <Flat
        points={rect(FAR_LEFT, TILED, FAR_RIGHT, FLOOR_Y, WALL)}
        className="fill-weiss"
      />
      <path d={joints} className="fill-none stroke-linie" />
      <Flat
        points={rect(FAR_LEFT, TILED, FAR_RIGHT, TILED + 4, WALL)}
        className={paint("occlusion")}
      />
      <Box
        at={[FAR_LEFT, TILED - 2.6, WALL - 1.6]}
        size={[FAR_RIGHT - FAR_LEFT, 2.6, 1.6]}
        fill="fill-holz"
        grain="x"
        hide={["side"]}
        seed={4}
      />
    </g>
  );
}

/** The mirror in an oak frame, the light of the room on the glass. */
const MIRROR = [30, -4, 84, 44] as const;

function Mirror() {
  const [l, t, r, b] = MIRROR;
  const z = WALL - 3;
  const frame = 2.6;
  return (
    <g>
      <Flat
        points={rect(l + 3, t + 4, r + 4, b + 4, WALL)}
        className="fill-graphit/15"
      />
      <Box at={[l, t, z]} size={[r - l, b - t, 3]} fill="fill-holz" seed={8} />
      <Flat
        points={rect(l + frame, t + frame, r - frame, b - frame, z)}
        className="fill-linie stroke-graphit/30"
      />
      <Flat
        points={rect(l + frame, t + frame, r - frame, b - frame, z)}
        className={paint("metal")}
      />
      {[
        [10, 22],
        [26, 31],
      ].map(([from, to]) => (
        <Flat
          key={from}
          points={[
            [l + from + 12, t + frame + 0.4, z],
            [l + to + 12, t + frame + 0.4, z],
            [l + to - 8, b - frame - 0.4, z],
            [l + from - 8 + (from === 10 ? 2 : 0), b - frame - 0.4, z],
          ]}
          className="fill-weiss/45"
        />
      ))}
    </g>
  );
}

/** The fronts of the two drawers, in walnut, with a grip cut along the top. */
function DrawerFront({
  x,
  width,
  open = 0,
  seed,
}: {
  x: number;
  width: number;
  open?: number;
  seed: number;
}) {
  const top = TOP + THICK + 2.4;
  return (
    <Box
      at={[x, top, -FRONT - open]}
      size={[width, BOTTOM - top - 0.6, FRONT]}
      fill="fill-holz-dunkel"
      grain="x"
      knots={1}
      seed={seed}
    />
  );
}

/**
 * The open drawer: its right side in beech with the dovetails (Schwalben)
 * that hold it to the front, its inside with folded towels.
 */
function OpenDrawer({ x, width }: { x: number; width: number }) {
  const top = TOP + THICK + 4;
  const bottom = BOTTOM - 2;
  const right = x + width - 0.2;
  const tails = [0, 1, 2, 3];
  const step = (bottom - top) / tails.length;
  return (
    <g>
      <Flat
        points={[
          [x + 1, top, 0],
          [right, top, 0],
          [right, top, -OPEN],
          [x + 1, top, -OPEN],
        ]}
        className="fill-holz-hell"
      />
      <Flat
        points={[
          [x + 1, top, 0],
          [right, top, 0],
          [right, top, -OPEN],
          [x + 1, top, -OPEN],
        ]}
        className="fill-graphit/50"
      />
      {[0, 1, 2].map((towel) => (
        <Box
          key={towel}
          at={[x + 3 + towel * 12.4, top - 0.6, -OPEN + 1]}
          size={[11.4, 3, OPEN - 1]}
          fill={
            ["fill-weiss", "fill-tannengruen", "fill-linie"][towel] ??
            "fill-weiss"
          }
          hide={["side"]}
        />
      ))}
      <Face
        corners={[
          [right, top, -OPEN],
          [right, top, 0],
          [right, bottom, 0],
          [right, bottom, -OPEN],
        ]}
        fill="fill-holz-hell"
        facing="side"
        grain="ab"
        seed={34}
      />
      {tails.map((tail) => {
        const y = top + tail * step;
        return (
          <Flat
            key={tail}
            points={[
              [right, y + step * 0.3, -OPEN],
              [right, y + step * 0.16, -OPEN + 4],
              [right, y + step * 0.84, -OPEN + 4],
              [right, y + step * 0.7, -OPEN],
            ]}
            className="fill-holz-dunkel/70"
          />
        );
      })}
    </g>
  );
}

/** The vanity in oiled walnut: body, top, two drawers, its shadows. */
function Vanity() {
  const half = MIDDLE - LEFT - JOINT * 1.5;
  return (
    <g>
      <Flat
        points={[
          [RIGHT, TOP + 3, WALL],
          [RIGHT + 8, TOP + 9, WALL],
          [RIGHT + 8, BOTTOM + 5, WALL],
          [RIGHT, BOTTOM, WALL],
        ]}
        className={paint("cast")}
      />
      <Flat
        points={[
          [LEFT + 2, BOTTOM, WALL],
          [RIGHT, BOTTOM, WALL],
          [RIGHT - 12, BOTTOM + 13, WALL],
          [LEFT + 2, BOTTOM + 13, WALL],
        ]}
        className={paint("occlusion")}
      />
      <FloorShadow y={FLOOR_Y} x={[LEFT - 8, RIGHT + 12]} z={[-12, WALL]} />
      <Box
        at={[LEFT, TOP + THICK, 0]}
        size={[RIGHT - LEFT, BOTTOM - TOP - THICK, WALL]}
        fill="fill-holz-dunkel"
        grain="y"
        hide={["top"]}
        seed={10}
      />
      <Flat
        points={rect(LEFT, TOP + THICK, RIGHT, BOTTOM, 0)}
        className="fill-graphit/60"
      />
      <DrawerFront x={LEFT + JOINT} width={half} seed={14} />
      <OpenDrawer x={MIDDLE + JOINT / 2} width={half} />
      <DrawerFront x={MIDDLE + JOINT / 2} width={half} open={OPEN} seed={18} />
      <Box
        at={[LEFT - 1, TOP, -2.4]}
        size={[RIGHT - LEFT + 2, THICK, WALL + 2.4]}
        fill="fill-holz-dunkel"
        grain="x"
        knots={1}
        seed={22}
      />
      <Flat
        points={rect(LEFT, TOP + THICK, MIDDLE, TOP + THICK + 3, -FRONT)}
        className={paint("occlusion")}
      />
    </g>
  );
}

/** A rounded rectangle lying at y, for the basin. */
const pool = (
  [x0, x1]: readonly [number, number],
  [z0, z1]: readonly [number, number],
  y: number,
  corner: number,
): Point[] => [
  [x0 + corner, y, z0],
  [x1 - corner, y, z0],
  [x1, y, z0],
  [x1, y, z0 + corner],
  [x1, y, z1 - corner],
  [x1, y, z1],
  [x1 - corner, y, z1],
  [x0 + corner, y, z1],
  [x0, y, z1],
  [x0, y, z1 - corner],
  [x0, y, z0 + corner],
  [x0, y, z0],
];

/** The basin on the top (Aufsatzbecken), white, its walls a little inwards. */
const BASIN = { x: [38, 76], z: [5, 25], height: 9 } as const;

function Basin() {
  const { x, z, height } = BASIN;
  const [x0, x1] = x;
  const [z0, z1] = z;
  const top = TOP - height;
  // The outline of the body: the near edge of the foot, the far corner.
  const foot = 3.4;
  return (
    <g>
      <FloorShadow y={TOP} x={[x0 - 3, x1 + 10]} z={[z0 - 3, z1 + 2]} />
      <Soft
        points={[
          [x0, top, z0 + 1],
          [x0, top, z0 + 1],
          [x0 + 1, TOP - 2, z0 + 1],
          [x0 + foot, TOP, z0 + 1.4],
          [x1 - foot, TOP, z0 + 1.4],
          [x1 - foot + 2, TOP, z0 + 4],
          [x1 - foot + 1, TOP, z1 - 3],
          [x1 - 0.6, TOP - 3, z1 - 2],
          [x1, top, z1 - 1],
          [x1, top, z1 - 1],
        ]}
        fill="fill-weiss"
        light="side"
      />
      <Soft
        points={[
          [x0, top, z0 + 1],
          [x0, top, z0 + 1],
          [x0 + 1, TOP - 2, z0 + 1],
          [x0 + foot, TOP, z0 + 1],
          [x1 - foot, TOP, z0 + 1],
          [x1 - 1, TOP - 2, z0 + 1],
          [x1, top, z0 + 1],
          [x1, top, z0 + 1],
        ]}
        fill="fill-weiss"
      />
      <Soft points={pool(x, z, top, 3)} fill="fill-weiss" light="top" />
      <Soft
        points={pool([x0 + 1.4, x1 - 1.4], [z0 + 1.4, z1 - 1.4], top, 3)}
        fill="fill-linie"
        light="occlusion"
      />
      <Soft
        points={pool([x0 + 5, x1 - 3], [z0 + 1.8, z1 - 6], top + 0.6, 3)}
        fill="fill-weiss/70"
        edge={false}
      />
      <Screw
        at={[(x0 + x1) / 2, top + 1, (z0 + z1) / 2 - 3]}
        r={1.1}
        slot={false}
      />
    </g>
  );
}

/** A tap of steel from the wall: rose, spout over the basin, lever. */
function Tap() {
  const x = (BASIN.x[0] + BASIN.x[1]) / 2;
  const y = 52;
  return (
    <g>
      <Screw at={[x, y, WALL - 0.4]} r={2.2} slot={false} />
      <Screw at={[x + 9, y, WALL - 0.4]} r={2.2} slot={false} />
      <Box
        at={[x + 8.2, y - 0.8, WALL - 5]}
        size={[1.6, 1.6, 5]}
        fill="fill-schiefer"
        metal
      />
      <Box
        at={[x + 8.4, y - 5, WALL - 5.4]}
        size={[1.2, 5, 1]}
        fill="fill-schiefer"
        metal
      />
      <Box
        at={[x - 0.8, y - 0.8, WALL - 16]}
        size={[1.6, 1.6, 16]}
        fill="fill-schiefer"
        metal
      />
      <Box
        at={[x - 0.6, y + 0.8, WALL - 15.8]}
        size={[1.2, 1.8, 1.2]}
        fill="fill-graphit"
        metal
      />
    </g>
  );
}

/** On the top: a plant in a pot, a soap dispenser, a glass with brushes. */
function OnTheTop() {
  const z = 16;
  const pot = TOP - 7;
  const stem: Point = [24.4, pot, z + 3];
  return (
    <g>
      <FloorShadow y={TOP} x={[17, 33]} z={[z - 4, z + 11]} />
      {(
        [
          [-9, -6, 1.8, "fill-tannengruen"],
          [9, -8, 1.8, "fill-tannengruen-dunkel"],
          [-5, -14, 2, "fill-tannengruen-dunkel"],
          [5, -15, 2, "fill-tannengruen"],
          [0, -18, 2, "fill-tannengruen"],
        ] as const
      ).map(([dx, dy, width, fill]) => (
        <Leaf
          key={`${dx}-${dy}`}
          base={stem}
          tip={[stem[0] + dx, stem[1] + dy, stem[2]]}
          width={width}
          fill={fill}
        />
      ))}
      <Box at={[20.4, pot, z]} size={[8, 7, 6.6]} fill="fill-werkstatt" />
      <FloorShadow y={TOP} x={[80, 98]} z={[z - 4, z + 8]} />
      <Box at={[82, TOP - 9, z]} size={[4.4, 9, 4]} fill="fill-tannengruen" />
      <Box
        at={[83.6, TOP - 11.4, z + 1.4]}
        size={[1.2, 2.4, 1.2]}
        fill="fill-graphit"
        metal
      />
      <Box
        at={[81.6, TOP - 12.2, z + 1.4]}
        size={[3.2, 1, 1.2]}
        fill="fill-graphit"
        metal
      />
      {[
        [91, 14.6, "fill-holz-hell"],
        [93, 13.4, "fill-tannengruen"],
      ].map(([x, long, fill]) => (
        <Box
          key={String(x)}
          at={[Number(x), TOP - Number(long), z + 1.6]}
          size={[0.8, Number(long) - 4, 0.8]}
          fill={String(fill)}
        />
      ))}
      <Box at={[90, TOP - 7.4, z]} size={[5, 7.4, 4.4]} fill="fill-linie" />
    </g>
  );
}

/**
 * A ladder of oak leaning on the wall beside the vanity, a green and a
 * white towel over its rungs.
 */
function Towels() {
  const left = 112;
  const right = 134;
  const top = 18;
  // The ladder leans: its foot stands away from the wall.
  const zAt = (y: number): number =>
    WALL - 2 - ((y - top) / (FLOOR_Y - top)) * 12;
  const rungs = [28, 50, 72, 94] as const;
  const rail = (x: number, seed: number) => (
    <g key={x}>
      <Face
        corners={[
          [x, top, zAt(top)],
          [x + 2.4, top, zAt(top)],
          [x + 2.4, FLOOR_Y, zAt(FLOOR_Y)],
          [x, FLOOR_Y, zAt(FLOOR_Y)],
        ]}
        fill="fill-holz"
        grain="ad"
        seed={seed}
      />
      <Face
        corners={[
          [x + 2.4, top, zAt(top)],
          [x + 2.4, top, zAt(top) + 2],
          [x + 2.4, FLOOR_Y, zAt(FLOOR_Y) + 2],
          [x + 2.4, FLOOR_Y, zAt(FLOOR_Y)],
        ]}
        fill="fill-holz"
        facing="side"
      />
      <Face
        corners={[
          [x, top, zAt(top)],
          [x + 2.4, top, zAt(top)],
          [x + 2.4, top, zAt(top) + 2],
          [x, top, zAt(top) + 2],
        ]}
        fill="fill-holz"
        facing="top"
      />
    </g>
  );
  const towel = (
    rung: number,
    x0: number,
    x1: number,
    long: number,
    fill: string,
    stripe: string,
  ) => {
    const z = zAt(rung) - 1.4;
    return (
      <g key={rung}>
        <Box at={[x0, rung - 1.2, z]} size={[x1 - x0, long, 3]} fill={fill} />
        {[long - 5, long - 3.4].map((y) => (
          <Line
            key={y}
            points={[
              [x0 + 0.4, rung + y, z],
              [x1 - 0.4, rung + y, z],
            ]}
            className={stripe}
          />
        ))}
        {[0.32, 0.68].map((share) => (
          <Line
            key={share}
            points={[
              [x0 + (x1 - x0) * share, rung + 2, z],
              [x0 + (x1 - x0) * share, rung + long - 7, z],
            ]}
            className="stroke-graphit/10"
          />
        ))}
      </g>
    );
  };
  return (
    <g>
      <FloorShadow
        y={FLOOR_Y}
        x={[left - 4, right + 8]}
        z={[zAt(FLOOR_Y) - 5, WALL]}
      />
      <Flat
        points={[
          [right + 2.4, top + 4, WALL],
          [right + 5, top + 6, WALL],
          [right + 12, FLOOR_Y, WALL],
          [right + 4, FLOOR_Y, WALL],
        ]}
        className="fill-graphit/10"
      />
      {rail(left, 40)}
      {rungs.map((y, index) => (
        <Box
          key={y}
          at={[left + 2.4, y, zAt(y) + 0.4]}
          size={[right - left - 2.4, 1.8, 1.4]}
          fill="fill-holz"
          grain="x"
          hide={["side"]}
          seed={46 + index * 3}
        />
      ))}
      {rail(right, 43)}
      {towel(
        rungs[0],
        left + 4,
        right - 2,
        30,
        "fill-tannengruen",
        "stroke-moos/50",
      )}
      {towel(
        rungs[2],
        left + 3.4,
        right - 5,
        24,
        "fill-weiss",
        "stroke-schiefer",
      )}
    </g>
  );
}

/**
 * Badmöbel aus Massivholz, in relief: a vanity in oiled walnut that hangs
 * on the tiled wall, the floor below it free. The right drawer stands open
 * and shows its side in beech with the dovetails, and towels inside. On the
 * top a white basin, a plant, soap and a glass with brushes; a steel tap
 * comes out of the wall. Above, a mirror in an oak frame; beside it a
 * ladder of oak with two towels. A tiled floor.
 */
export const badmoebel: Motif = {
  floor: "tiles",
  size: VIEW,
  maxWidth: 88,
  maxHeight: 80,
  wallLine: WALL_LINE,
  center: 49,
  bounds: [
    Math.floor(FAR_LEFT + WALL * DEPTH_X) - 6,
    -30,
    Math.ceil(FAR_RIGHT + WALL * DEPTH_X) + 2,
    132,
  ],
  Drawing,
};
