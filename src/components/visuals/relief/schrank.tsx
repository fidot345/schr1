import {
  Box,
  DEPTH_Y,
  Face,
  Flat,
  type Point,
  Recess,
  ReliefFloor,
  ReliefStage,
} from "./solid";

/** The drawing, 158 x 160 units. */
const VIEW = [158, 160] as const;
/** The floor at the front (z = 0); the wardrobe stands against the wall. */
const FLOOR_Y = 156;
const DEPTH = 36;
const WALL_LINE = VIEW[1] - (FLOOR_Y - DEPTH * DEPTH_Y);

/** The carcass: left edge, width, top and bottom (where the plinth starts). */
const LEFT = 14;
const WIDTH = 114;
const RIGHT = LEFT + WIDTH;
const TOP = 16;
const BOTTOM = 148;

/** Three doors with 1.2 joints (Schattenfugen) between them. */
const DOOR_WIDTH = 36.8;
const DOOR_TOP = 16.6;
const DOOR_HEIGHT = 130.8;
const CLOSED_DOORS = [52.6, 90.6] as const;
/** The handles of the closed doors sit next to the open one. */
const HANDLES = [55, 93] as const;

/** The left door stands open at 50°, turned about its back left edge. */
const HINGE = 14.6;
const OPEN = (50 * Math.PI) / 180;
const turned = (u: number, s: number, y: number): Point => [
  HINGE + u * Math.cos(OPEN) + s * Math.sin(OPEN),
  y,
  -u * Math.sin(OPEN) + s * Math.cos(OPEN),
];

/** The open compartment: inside the side, top, bottom and middle boards. */
const OPENING = [16, 18, 52, 146] as const;
const SHELVES = [46, 72, 98, 122] as const;

type Stack = {
  /** Left edge and the board it lies on. */
  x: number;
  y: number;
  width: number;
  /** Folded linen from the bottom up. */
  layers: readonly string[];
};

const STACKS: readonly Stack[] = [
  {
    x: 19,
    y: 72,
    width: 13,
    layers: ["fill-schiefer", "fill-linie", "fill-schiefer", "fill-weiss"],
  },
  {
    x: 34,
    y: 72,
    width: 13,
    layers: ["fill-tannengruen", "fill-moos", "fill-tannengruen"],
  },
  {
    x: 19,
    y: 98,
    width: 13,
    layers: [
      "fill-weiss",
      "fill-linie",
      "fill-weiss",
      "fill-moos",
      "fill-linie",
    ],
  },
  {
    x: 34,
    y: 98,
    width: 13,
    layers: ["fill-werkstatt", "fill-schiefer", "fill-werkstatt"],
  },
  {
    x: 22,
    y: 122,
    width: 16,
    layers: ["fill-linie", "fill-tannengruen", "fill-linie"],
  },
  {
    x: 19,
    y: 146,
    width: 26,
    layers: ["fill-moos", "fill-linie", "fill-werkstatt", "fill-moos"],
  },
];
const LAYER = 3.2;

/** A pile of folded linen on a shelf, every layer a little off the one below. */
function Linen({ x, y, width, layers }: Stack) {
  return (
    <g>
      {layers
        .map((fill, index) => ({
          fill,
          top: y - LAYER * (index + 1),
          shift: (index % 2) * 0.6,
        }))
        .map((layer) => (
          <Box
            key={layer.top}
            at={[x + layer.shift, layer.top, 6]}
            size={[width - 0.6, LAYER, 15]}
            fill={layer.fill}
          />
        ))}
    </g>
  );
}

/** A bar handle standing off a door, with its shadow on the door. */
function Handle({ x }: { x: number }) {
  return (
    <g>
      <Flat
        points={[
          [x + 1.4, 71, -2],
          [x + 2.8, 72.4, -2],
          [x + 2.8, 93.6, -2],
          [x + 1.4, 92, -2],
        ]}
        className="fill-graphit/25"
      />
      <Box at={[x, 70, -4.6]} size={[1.4, 22, 2.6]} fill="fill-graphit" />
    </g>
  );
}

/** The open door: its back edge, its top edge, its face and handle. */
function OpenDoor() {
  const bottom = DOOR_TOP + DOOR_HEIGHT;
  const w = DOOR_WIDTH;
  return (
    <g>
      <Flat
        points={[
          [HINGE, FLOOR_Y, 0],
          turned(w, 0, FLOOR_Y),
          turned(w + 3, 2, FLOOR_Y),
          [HINGE + 3, FLOOR_Y, 1],
        ]}
        className="fill-graphit/10"
      />
      <Face
        corners={[
          turned(w, -2, DOOR_TOP),
          turned(w, 0, DOOR_TOP),
          turned(w, 0, bottom),
          turned(w, -2, bottom),
        ]}
        fill="fill-holz"
        shade="side"
      />
      <Face
        corners={[
          turned(0, -2, DOOR_TOP),
          turned(w, -2, DOOR_TOP),
          turned(w, 0, DOOR_TOP),
          turned(0, 0, DOOR_TOP),
        ]}
        fill="fill-holz"
        shade="end"
      />
      <Face
        corners={[
          turned(0, -2, DOOR_TOP),
          turned(w, -2, DOOR_TOP),
          turned(w, -2, bottom),
          turned(0, -2, bottom),
        ]}
        fill="fill-holz"
        grain="ad"
        seed={90}
      />
      <Face
        corners={[
          turned(w - 2.3, -4.6, 70),
          turned(w - 2.3, -2, 70),
          turned(w - 2.3, -2, 92),
          turned(w - 2.3, -4.6, 92),
        ]}
        fill="fill-graphit"
        shade="side"
      />
      <Face
        corners={[
          turned(w - 3.7, -4.6, 70),
          turned(w - 2.3, -4.6, 70),
          turned(w - 2.3, -4.6, 92),
          turned(w - 3.7, -4.6, 92),
        ]}
        fill="fill-graphit"
      />
    </g>
  );
}

/** A dimension line (Maßlinie) up the left side, without numbers. */
function Dimension() {
  return (
    <g
      className="fill-none stroke-schiefer @max-xs:hidden"
      strokeWidth={0.75}
      vectorEffect="non-scaling-stroke"
    >
      <line
        x1={6}
        y1={13}
        x2={6}
        y2={FLOOR_Y}
        vectorEffect="non-scaling-stroke"
      />
      <line
        x1={3.5}
        y1={13}
        x2={8.5}
        y2={13}
        vectorEffect="non-scaling-stroke"
      />
      <line
        x1={3.5}
        y1={FLOOR_Y}
        x2={8.5}
        y2={FLOOR_Y}
        vectorEffect="non-scaling-stroke"
      />
    </g>
  );
}

/**
 * Schränke & Möbel, in relief: a built-in wardrobe with three doors
 * against the wall, the left one open. Inside, shelves with folded linen
 * and a box; outside, bar handles, joints between the doors, a recessed
 * plinth, a top board, shadows on the wall and the floor, a dimension
 * line. Straight lines, as the company builds.
 */
export function SchrankRelief() {
  const [left, top, right, bottom] = OPENING;
  const edge = (points: readonly Point[]) => (
    <Face
      corners={[points[0], points[1], points[2], points[3]]}
      fill="fill-holz"
    />
  );

  return (
    <>
      <ReliefFloor surface="bg-holz-hell floor-boards" />
      <ReliefStage
        size={VIEW}
        maxWidth={80}
        maxHeight={78}
        wallLine={WALL_LINE}
      >
        <Flat
          points={[
            [RIGHT, TOP, DEPTH],
            [RIGHT + 8, TOP + 8, DEPTH],
            [RIGHT + 8, FLOOR_Y, DEPTH],
            [RIGHT, FLOOR_Y, DEPTH],
          ]}
          className="fill-graphit/10"
        />
        <Flat
          points={[
            [RIGHT, TOP, DEPTH],
            [RIGHT + 4, TOP + 4, DEPTH],
            [RIGHT + 4, FLOOR_Y, DEPTH],
            [RIGHT, FLOOR_Y, DEPTH],
          ]}
          className="fill-graphit/10"
        />
        <Flat
          points={[
            [RIGHT, FLOOR_Y, 0],
            [RIGHT + 6, FLOOR_Y, 1],
            [RIGHT + 6, FLOOR_Y, DEPTH],
            [RIGHT, FLOOR_Y, DEPTH],
          ]}
          className="fill-graphit/10"
        />
        <Flat
          points={[
            [LEFT, FLOOR_Y, -3],
            [RIGHT, FLOOR_Y, -3],
            [RIGHT, FLOOR_Y, 4],
            [LEFT, FLOOR_Y, 4],
          ]}
          className="fill-graphit/10"
        />
        <Flat
          points={[
            [LEFT, FLOOR_Y, 0],
            [RIGHT, FLOOR_Y, 0],
            [RIGHT, FLOOR_Y, 4],
            [LEFT, FLOOR_Y, 4],
          ]}
          className="fill-graphit/20"
        />

        <Box
          at={[LEFT + 3, BOTTOM, 4]}
          size={[WIDTH - 6, FLOOR_Y - BOTTOM, DEPTH - 5]}
          fill="fill-holz-dunkel"
          grain="x"
          hide={["top"]}
          seed={2}
        />
        <Flat
          points={[
            [LEFT + 3, BOTTOM, 4],
            [RIGHT - 3, BOTTOM, 4],
            [RIGHT - 3, BOTTOM + 2.5, 4],
            [LEFT + 3, BOTTOM + 2.5, 4],
          ]}
          className="fill-graphit/30"
        />

        <Box
          at={[LEFT, TOP, 0]}
          size={[WIDTH, BOTTOM - TOP, DEPTH]}
          fill="fill-holz"
          grain="y"
          hide={["top"]}
          seed={4}
        />
        <Flat
          points={[
            [LEFT, TOP, 0],
            [RIGHT, TOP, 0],
            [RIGHT, BOTTOM, 0],
            [LEFT, BOTTOM, 0],
          ]}
          className="fill-graphit/45"
        />

        <Recess opening={OPENING} depth={DEPTH - 2} fill="fill-holz-hell" />
        <Flat
          points={[
            [left, top, 0],
            [right, top, 0],
            [right, top + 4, 0],
            [left, top + 6, 0],
          ]}
          className="fill-graphit/15"
        />
        {SHELVES.map((shelf, index) => (
          <Box
            key={shelf}
            at={[left, shelf, 1]}
            size={[right - left, 1.6, DEPTH - 3]}
            fill="fill-holz-hell"
            grain="x"
            hide={["side"]}
            seed={10 + index}
          />
        ))}
        <Box
          at={[20, 36, 8]}
          size={[22, 10, 18]}
          fill="fill-holz-hell"
          grain="x"
          seed={20}
        />
        {STACKS.map((stack) => (
          <Linen key={`${stack.x}-${stack.y}`} {...stack} />
        ))}

        {edge([
          [LEFT, TOP, 0],
          [left, TOP, 0],
          [left, BOTTOM, 0],
          [LEFT, BOTTOM, 0],
        ])}
        {edge([
          [left, TOP, 0],
          [right + 1, TOP, 0],
          [right + 1, top, 0],
          [left, top, 0],
        ])}
        {edge([
          [left, bottom, 0],
          [right + 1, bottom, 0],
          [right + 1, BOTTOM, 0],
          [left, BOTTOM, 0],
        ])}
        {edge([
          [right, top, 0],
          [right + 1, top, 0],
          [right + 1, bottom, 0],
          [right, bottom, 0],
        ])}

        {CLOSED_DOORS.map((door, index) => (
          <Box
            key={door}
            at={[door, DOOR_TOP, -2]}
            size={[DOOR_WIDTH, DOOR_HEIGHT, 2]}
            fill="fill-holz"
            grain="y"
            seed={30 + index * 3}
          />
        ))}
        {HANDLES.map((handle) => (
          <Handle key={handle} x={handle} />
        ))}
        <Box
          at={[LEFT - 1, TOP - 3, -1]}
          size={[WIDTH + 2, 3, DEPTH + 1]}
          fill="fill-holz"
          grain="x"
          seed={40}
        />
        <OpenDoor />
        <Dimension />
      </ReliefStage>
    </>
  );
}
