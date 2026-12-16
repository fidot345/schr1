import {
  Box,
  DEPTH_Y,
  Face,
  Flat,
  FloorShadow,
  Line,
  type Motif,
  type Point,
  paint,
  rect,
  ring,
  Screw,
  Soft,
} from "./solid";
import { Shoes } from "./things";

/** The parts of the drawing, in its units. */
function Drawing() {
  return (
    <>
      <Door />
      <Shelf />
      <HookBoard />
      <OnTheHooks />
      <Bench />
      <Boots />
    </>
  );
}

/** The drawing, 166 x 118 units: 2 cm a unit. */
const VIEW = [166, 118] as const;
/** The floor at the front of the bench (z = 0); the wall behind it. */
const FLOOR_Y = 112;
const WALL = 18;
const WALL_LINE = VIEW[1] - (FLOOR_Y - WALL * DEPTH_Y);

/** The unit: a shallow bench, a board with hooks, a shelf above it. */
const LEFT = 8;
const RIGHT = 100;
const SEAT = 90;
const SHELF = { y: 19, depth: 13, thick: 2 } as const;
const HOOKS = { top: 30, height: 7, thick: 1.6 } as const;
const HOOK_Y = HOOKS.top + 3;
const HOOK_XS = [19, 38, 57, 74, 89] as const;

/** The door of the hallway, its casing in the oak of the unit. */
const DOOR = { left: 116, right: 152, top: 10, casing: 4.5 } as const;

/** A white door with two panels, mitred oak casing, a lever of steel. */
function Door() {
  const { left, right, top, casing } = DOOR;
  const z = WALL - 2;
  const leaf = WALL - 0.6;
  // The grain starts at the first corner and runs along the board, so each
  // board starts at its square end or its inner edge: past the mitre the
  // lines stay on the casing.
  const boards: readonly {
    corners: readonly [Point, Point, Point, Point];
    grain: "ab" | "ad";
  }[] = [
    {
      corners: [
        [left - casing, FLOOR_Y, z],
        [left, FLOOR_Y, z],
        [left, top, z],
        [left - casing, top - casing, z],
      ],
      grain: "ad",
    },
    {
      corners: [
        [right, FLOOR_Y, z],
        [right + casing, FLOOR_Y, z],
        [right + casing, top - casing, z],
        [right, top, z],
      ],
      grain: "ad",
    },
    {
      corners: [
        [left, top, z],
        [right, top, z],
        [right + casing, top - casing, z],
        [left - casing, top - casing, z],
      ],
      grain: "ab",
    },
  ];
  const lever: Point = [left + 4, FLOOR_Y - 52, leaf];
  return (
    <g>
      <Flat
        points={rect(
          right + casing,
          top - casing + 2,
          right + casing + 3,
          FLOOR_Y,
          WALL,
        )}
        className={paint("cast")}
      />
      <FloorShadow
        y={FLOOR_Y}
        x={[left - casing - 2, right + casing + 3]}
        z={[WALL - 6, WALL]}
      />
      <Face corners={rect(left, top, right, FLOOR_Y, leaf)} fill="fill-weiss" />
      {[
        [top + 7, top + 46],
        [top + 53, FLOOR_Y - 9],
      ].map(([y0, y1]) => (
        <g key={y0}>
          <Flat
            points={rect(left + 7, y0, right - 7, y1, leaf)}
            className="fill-graphit/5 stroke-graphit/30"
          />
          <Line
            points={[
              [left + 7.6, y1 - 0.6, leaf],
              [left + 7.6, y0 + 0.6, leaf],
              [right - 7.6, y0 + 0.6, leaf],
            ]}
            className="stroke-graphit/20"
          />
          <Flat
            points={rect(left + 10, y0 + 3, right - 10, y1 - 3, leaf)}
            className="fill-weiss stroke-graphit/20"
          />
        </g>
      ))}
      <Flat
        points={rect(left, top, right, top + 4, leaf)}
        className={paint("occlusion")}
      />
      {boards.map(({ corners, grain }, index) => (
        <Face
          key={corners.join(" ")}
          corners={corners}
          fill="fill-holz"
          grain={grain}
          seed={50 + index * 3}
        />
      ))}
      <Line
        points={[
          [left - casing + 0.6, FLOOR_Y, z],
          [left - casing + 0.6, top - casing + 0.6, z],
          [right + casing - 0.6, top - casing + 0.6, z],
        ]}
        className="stroke-weiss/45"
      />
      <Face
        corners={[
          [left - casing, top - casing, z],
          [right + casing, top - casing, z],
          [right + casing, top - casing, WALL],
          [left - casing, top - casing, WALL],
        ]}
        fill="fill-holz"
        facing="top"
      />
      <Face
        corners={[
          [right + casing, top - casing, z],
          [right + casing, top - casing, WALL],
          [right + casing, FLOOR_Y, WALL],
          [right + casing, FLOOR_Y, z],
        ]}
        fill="fill-holz"
        facing="side"
      />
      <Flat
        points={rect(
          lever[0] + 0.6,
          lever[1] + 1.2,
          lever[0] + 10,
          lever[1] + 2.8,
          leaf,
        )}
        className="fill-graphit/20"
      />
      <Screw at={[lever[0], lever[1], leaf - 0.2]} r={1.9} slot={false} />
      <Screw at={[lever[0], lever[1] + 8, leaf - 0.2]} r={1.4} slot={false} />
      <Box
        at={[lever[0] - 0.6, lever[1] - 0.7, leaf - 3]}
        size={[9.6, 1.4, 1.2]}
        fill="fill-schiefer"
        metal
      />
    </g>
  );
}

/** The shelf (Ablage) on two brackets: a basket, blankets, a hat. */
function Shelf() {
  const { y, depth, thick } = SHELF;
  const z = WALL - depth;
  return (
    <g>
      <Flat
        points={rect(LEFT + 2, y + thick, RIGHT, y + thick + 9, WALL)}
        className={paint("occlusion")}
      />
      {[LEFT + 10, RIGHT - 13].map((x, index) => (
        <g key={x}>
          <Box
            at={[x, y + thick, WALL - 1.6]}
            size={[2.4, 9, 1.6]}
            fill="fill-holz"
            grain="y"
            seed={12 + index * 3}
          />
          <Box
            at={[x, y + thick, z + 2]}
            size={[2.4, 2, depth - 3]}
            fill="fill-holz"
            grain="z"
            seed={18 + index * 3}
          />
        </g>
      ))}
      <Box
        at={[LEFT, y, z]}
        size={[RIGHT - LEFT, thick, depth]}
        fill="fill-holz"
        grain="x"
        knots={1}
        seed={6}
      />

      <FloorShadow y={y} x={[12, 38]} z={[z, WALL - 1]} />
      <Box
        at={[14, y - 11, z + 2]}
        size={[21, 11, 9]}
        fill="fill-holz-hell"
        seed={24}
      />
      <Box
        at={[13.8, y - 11, z + 1.8]}
        size={[21.4, 1.6, 9.4]}
        fill="fill-holz"
        hide={["top"]}
      />
      {[7.4, 5.2, 3].map((weave) => (
        <Line
          key={weave}
          points={[
            [14.6, y - weave, z + 2],
            [34.4, y - weave, z + 2],
          ]}
          className="stroke-holz-dunkel/40"
        />
      ))}

      <FloorShadow y={y} x={[43, 66]} z={[z, WALL - 1]} />
      {["fill-schiefer", "fill-linie", "fill-tannengruen"].map(
        (fill, index) => (
          <Box
            key={fill}
            at={[45 + (index % 2) * 0.8, y - 3.4 * (index + 1), z + 2]}
            size={[18, 3.4, 9]}
            fill={fill}
          />
        ),
      )}

      <FloorShadow y={y} x={[70, 97]} z={[z, WALL - 1]} />
      <Soft
        points={[
          [72, y, z + 1],
          [93, y, z + 1],
          [97, y - 0.6, z + 5],
          [93, y - 1.2, z + 10],
          [76, y - 1.2, z + 10],
          [71, y - 0.6, z + 4],
        ]}
        fill="fill-werkstatt"
      />
      <Soft
        points={[
          [76, y - 1, z + 4],
          [76.6, y - 8.6, z + 4],
          [80, y - 10.4, z + 5],
          [84, y - 9, z + 5],
          [88, y - 10.4, z + 5],
          [91, y - 8, z + 4],
          [91.6, y - 1, z + 4],
          [84, y, z + 3],
        ]}
        fill="fill-werkstatt"
      />
      <Soft
        points={[
          [76, y - 3.6, z + 4],
          [84, y - 2.8, z + 3.4],
          [91.8, y - 3.6, z + 4],
          [91.8, y - 3.6, z + 4],
          [91.8, y - 1.4, z + 4],
          [91.8, y - 1.4, z + 4],
          [84, y - 0.4, z + 3.4],
          [76, y - 1.4, z + 4],
          [76, y - 1.4, z + 4],
        ]}
        fill="fill-graphit"
      />
    </g>
  );
}

/** The board the hooks sit on, oak, and its shadow on the wall. */
function HookBoard() {
  const { top, height, thick } = HOOKS;
  return (
    <g>
      <Flat
        points={rect(LEFT + 1, top + height, RIGHT + 2, top + height + 4, WALL)}
        className={paint("occlusion")}
      />
      <Box
        at={[LEFT, top, WALL - thick]}
        size={[RIGHT - LEFT, height, thick]}
        fill="fill-holz"
        grain="x"
        knots={2}
        seed={30}
      />
    </g>
  );
}

/** A hook of black steel: a plate with a screw, the arm, its tip turned up. */
function Hook({ x }: { x: number }) {
  const z = WALL - HOOKS.thick;
  return (
    <g>
      <Box
        at={[x - 1, HOOK_Y - 2, z - 0.4]}
        size={[2, 5, 0.4]}
        fill="fill-graphit"
      />
      <Box
        at={[x - 0.6, HOOK_Y + 1.4, z - 4.4]}
        size={[1.2, 1.1, 4]}
        fill="fill-graphit"
        metal
      />
      <Box
        at={[x - 0.6, HOOK_Y - 0.6, z - 4.6]}
        size={[1.2, 2.2, 1]}
        fill="fill-graphit"
        metal
      />
    </g>
  );
}

/** A jacket on its loop, seen from the front: sleeves, body, collar, zip. */
function Jacket({
  x,
  long,
  wide,
  fill,
  lining,
}: {
  x: number;
  long: number;
  wide: number;
  fill: string;
  lining: string;
}) {
  const y = HOOK_Y + 1;
  const z = WALL - 5;
  const at = (dx: number, dy: number): Point => [x + dx, y + dy, z];
  const half = wide / 2;
  const body = [
    at(-2.6, 0),
    at(2.6, 0),
    at(half - 1.6, 3.4),
    at(half - 0.4, 8),
    at(half - 1.2, 16),
    at(half - 0.4, long),
    at(half - 0.4, long),
    at(0, long + 0.8),
    at(0.4 - half, long),
    at(0.4 - half, long),
    at(1.2 - half, 16),
    at(0.4 - half, 8),
    at(1.6 - half, 3.4),
  ];
  return (
    <g>
      <Soft
        points={body.map(([px, py]) => [px + 3, py + 3, WALL])}
        fill="fill-graphit/10"
        edge={false}
      />
      {[-1, 1].map((side) => (
        <Soft
          key={side}
          points={[
            at(side * (half - 3), 2.6),
            at(side * (half + 0.6), 5),
            at(side * (half + 2.4), long * 0.5),
            at(side * (half + 2.6), long * 0.82),
            at(side * (half + 2.6), long * 0.82),
            at(side * (half - 1.4), long * 0.84),
            at(side * (half - 1.4), long * 0.84),
            at(side * (half - 2.4), long * 0.4),
          ]}
          fill={fill}
          light={side > 0 ? "side" : "front"}
        />
      ))}
      <Soft points={body} fill={fill} />
      <Soft
        points={[
          at(-3, 0.4),
          at(0, -1),
          at(3, 0.4),
          at(1.6, 4.4),
          at(0, 6.4),
          at(-1.6, 4.4),
        ]}
        fill={lining}
      />
      <Line
        points={[at(0, 5.4), at(0, long + 0.4)]}
        className="stroke-graphit/50"
      />
      {[-1, 1].map((side) => (
        <Line
          key={side}
          points={[
            at(side * 2.6, long * 0.62),
            at(side * (half - 2), long * 0.56),
          ]}
          className="stroke-graphit/50"
        />
      ))}
      <Line
        points={[at(-half + 2.6, 12), at(-half + 2, long - 3)]}
        className="stroke-weiss/20"
      />
    </g>
  );
}

/** A linen bag on its two handles. */
function Bag({ x }: { x: number }) {
  const y = HOOK_Y + 1;
  const z = WALL - 5;
  const at = (dx: number, dy: number): Point => [x + dx, y + dy, z];
  const body = [
    at(-6, 14),
    at(-6, 14),
    at(6, 14),
    at(6, 14),
    at(7.2, 30),
    at(6.4, 33),
    at(-6.4, 33),
    at(-7.2, 30),
  ];
  return (
    <g>
      <Soft
        points={body.map(([px, py]) => [px + 3, py + 3, WALL])}
        fill="fill-graphit/10"
        edge={false}
      />
      <Line
        points={[at(-3.6, 14), at(-0.8, 1), at(0.8, 1), at(3.6, 14)]}
        className="stroke-holz-dunkel"
      />
      <Line
        points={[at(-2.8, 14), at(-0.4, 1.4), at(0.4, 1.4), at(2.8, 14)]}
        className="stroke-holz-dunkel"
      />
      <Soft points={body} fill="fill-weiss" />
      <Line points={[at(-6, 16), at(6, 16)]} className="stroke-graphit/20" />
      <Soft points={ring(at(0, 24), 3)} fill="fill-tannengruen" />
    </g>
  );
}

/** A long umbrella on its crook. */
function Umbrella({ x }: { x: number }) {
  const y = HOOK_Y + 1;
  const z = WALL - 5;
  const at = (dx: number, dy: number): Point => [x + dx, y + dy, z];
  return (
    <g>
      <Soft
        points={[
          at(-1.4, 10),
          at(1.4, 10),
          at(1.4, 10),
          at(2.6, 18),
          at(1, 44),
          at(0.3, 48),
          at(-0.3, 48),
          at(-1, 44),
          at(-2.6, 18),
          at(-1.4, 10),
        ]}
        fill="fill-schiefer"
      />
      <Line points={[at(0.6, 11), at(0.2, 44)]} className="stroke-graphit/50" />
      <Soft
        points={[
          at(-0.7, 10.4),
          at(-0.7, 10.4),
          at(-0.7, 1),
          at(0, -1.8),
          at(2.2, -2.4),
          at(4.2, -1.2),
          at(4.3, 2.2),
          at(4.3, 2.2),
          at(3.1, 2.2),
          at(3.1, 2.2),
          at(3, 0),
          at(2, -1),
          at(0.9, -0.4),
          at(0.7, 1.6),
          at(0.7, 10.4),
          at(0.7, 10.4),
        ]}
        fill="fill-holz-dunkel"
      />
      <Line points={[at(0, 48), at(0, 50.6)]} className="stroke-graphit/70" />
    </g>
  );
}

/** The hooks and what hangs on them; one stays free. */
function OnTheHooks() {
  return (
    <g>
      {HOOK_XS.map((x) => (
        <Hook key={x} x={x} />
      ))}
      <Jacket
        x={HOOK_XS[0]}
        long={35}
        wide={15}
        fill="fill-tannengruen"
        lining="fill-tannengruen-dunkel"
      />
      <Jacket
        x={HOOK_XS[1]}
        long={44}
        wide={14}
        fill="fill-schiefer"
        lining="fill-graphit"
      />
      <Bag x={HOOK_XS[2]} />
      <Umbrella x={HOOK_XS[4]} />
    </g>
  );
}

/** The seat and the shoe rack: slats with gaps, front to back. */
const SEAT_SLATS = [0, 3.5, 7, 10.5, 14] as const;
const RACK_SLATS = [1.5, 7, 12.5] as const;
const RACK = 106;

/**
 * The bench: side boards and a middle one, a rack of slats for shoes, the
 * seat of oak slats, a cushion.
 */
function Bench() {
  const sides = [LEFT + 2, (LEFT + RIGHT) / 2 - 1.2, RIGHT - 4.4];
  return (
    <g>
      <Flat
        points={rect(LEFT + 4, SEAT, RIGHT, FLOOR_Y, WALL)}
        className="fill-graphit/10"
      />
      <FloorShadow y={FLOOR_Y} x={[LEFT - 4, RIGHT + 8]} z={[-6, WALL + 2]} />
      <FloorShadow y={FLOOR_Y} x={[LEFT, RIGHT + 2]} z={[0, WALL]} />
      {sides.slice(0, 1).map((x) => (
        <Box
          key={x}
          at={[x, SEAT + 1.8, 1]}
          size={[2.4, FLOOR_Y - SEAT - 1.8, WALL - 2]}
          fill="fill-holz"
          grain="y"
          seed={60}
        />
      ))}
      {[...RACK_SLATS].reverse().map((z, index) => (
        <Box
          key={z}
          at={[LEFT + 4.4, RACK, z]}
          size={[RIGHT - LEFT - 8.8, 1.4, 3.4]}
          fill="fill-holz"
          grain="x"
          hide={["side"]}
          seed={66 + index * 3}
        />
      ))}
      <Shoes at={[17, RACK, 2]} fill="fill-holz-dunkel" />
      <Shoes at={[33, RACK, 2]} fill="fill-graphit" />
      <Shoes at={[60, RACK, 2]} fill="fill-linie" />
      <Shoes at={[76, RACK, 2]} fill="fill-werkstatt" />
      {sides.slice(1).map((x, index) => (
        <Box
          key={x}
          at={[x, SEAT + 1.8, 1]}
          size={[2.4, FLOOR_Y - SEAT - 1.8, WALL - 2]}
          fill="fill-holz"
          grain="y"
          seed={78 + index * 3}
        />
      ))}
      <Flat
        points={[
          [LEFT + 4.4, SEAT + 1.8, 1],
          [RIGHT - 4.4, SEAT + 1.8, 1],
          [RIGHT - 4.4, SEAT + 6, 1],
          [LEFT + 4.4, SEAT + 6, 1],
        ]}
        className={paint("occlusion")}
      />
      <Flat
        points={[
          [LEFT, SEAT + 1, 0.4],
          [RIGHT, SEAT + 1, 0.4],
          [RIGHT, SEAT + 1, WALL - 0.6],
          [LEFT, SEAT + 1, WALL - 0.6],
        ]}
        className="fill-graphit/70"
      />
      {[...SEAT_SLATS].reverse().map((z, index) => (
        <Box
          key={z}
          at={[LEFT, SEAT, z]}
          size={[RIGHT - LEFT, 1.8, 2.8]}
          fill="fill-holz"
          grain="x"
          knots={index === 4 ? 1 : 0}
          seed={84 + index * 3}
        />
      ))}
      <FloorShadow y={SEAT} x={[60, 95]} z={[0, WALL - 1]} />
      <Box
        at={[62, SEAT - 3, 1.6]}
        size={[29, 3, 13.4]}
        fill="fill-tannengruen"
      />
      <Line
        points={[
          [62.6, SEAT - 1.5, 1.6],
          [90.4, SEAT - 1.5, 1.6],
        ]}
        className="stroke-moos/50"
      />
    </g>
  );
}

/** A pair of rubber boots on the floor beside the bench. */
function Boots() {
  const y = FLOOR_Y;
  const z = 4;
  return (
    <g>
      <FloorShadow y={y} x={[101, 120]} z={[z - 4, z + 13]} />
      {[103, 109.4].map((x) => (
        <g key={x}>
          <Soft
            points={[
              [x + 2.4, y, z - 1.4],
              [x + 5.2, y, z - 0.8],
              [x + 5.6, y, z + 4],
              [x + 5.2, y, z + 12],
              [x + 5.2, y, z + 12],
              [x + 5.2, y - 17, z + 12],
              [x + 5.2, y - 17, z + 12],
              [x + 0.2, y - 17, z + 8],
              [x + 0.2, y - 17, z + 8],
              [x + 0.2, y - 7, z + 7],
              [x - 0.4, y - 3.4, z + 1.4],
              [x - 0.4, y, z - 1],
            ]}
            fill="fill-tannengruen-dunkel"
          />
          <Soft
            points={[
              [x + 0.4, y - 17, z + 6.6],
              [x + 5, y - 17, z + 6.6],
              [x + 5.4, y - 17, z + 13],
              [x + 0.8, y - 17, z + 13],
            ]}
            fill="fill-graphit"
          />
          <Line
            points={[
              [x, y - 1.1, z - 0.6],
              [x + 4.8, y - 1.1, z - 0.8],
            ]}
            className="stroke-weiss/60"
          />
        </g>
      ))}
    </g>
  );
}

/**
 * Garderobe mit Sitzbank, in relief: a shallow bench of oak slats against
 * the wall with a rack for shoes below and a cushion, above it a board with
 * steel hooks and a shelf. Two jackets, a linen bag and an umbrella hang on
 * the hooks, a basket, blankets and a hat lie on the shelf, rubber boots
 * stand on the floor. On the right a white door in a casing of the same
 * oak.
 */
export const garderobe: Motif = {
  floor: "light-boards",
  size: VIEW,
  maxWidth: 92,
  maxHeight: 84,
  wallLine: WALL_LINE,
  bounds: [-2, -8, 176, 120],
  Drawing,
};
