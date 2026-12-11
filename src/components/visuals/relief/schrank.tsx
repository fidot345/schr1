import {
  Box,
  DEPTH_Y,
  Face,
  FaceSpot,
  Flat,
  FloorShadow,
  Line,
  type Point,
  paint,
  project,
  Recess,
  ReliefFloor,
  ReliefStage,
  ReliefVignette,
} from "./solid";

/** The drawing, 176 x 162 units. */
const VIEW = [176, 162] as const;
/** The floor at the front (z = 0); the wardrobe stands against the wall. */
const FLOOR_Y = 156;
const DEPTH = 36;
const WALL_LINE = VIEW[1] - (FLOOR_Y - DEPTH * DEPTH_Y);

/** The carcass: left edge, width, top and bottom (where the plinth starts). */
const LEFT = 34;
const WIDTH = 114;
const RIGHT = LEFT + WIDTH;
const TOP = 16;
const BOTTOM = 148;

/** Three doors with 1.2 joints (Schattenfugen) between them. */
const DOOR_WIDTH = 36.8;
const DOOR_TOP = 16.6;
const DOOR_BOTTOM = DOOR_TOP + 130.8;
const CLOSED_DOORS = [LEFT + 38.6, LEFT + 76.6] as const;

/**
 * The left door stands wide open, at 100°, turned about its back left
 * edge: past a right angle it shows its inside, with the cup hinges.
 */
const HINGE = LEFT + 0.6;
const OPEN = (100 * Math.PI) / 180;
const turned = (u: number, s: number, y: number): Point => [
  HINGE + u * Math.cos(OPEN) + s * Math.sin(OPEN),
  y,
  -u * Math.sin(OPEN) + s * Math.cos(OPEN),
];
const HINGES = [26, 82, 138] as const;

/** The open compartment: inside the side, top, bottom and middle boards. */
const OPENING = [LEFT + 2, 18, LEFT + 38, 146] as const;
const SHELVES = [46, 72, 98, 122] as const;
const SHELF = 1.6;

type Stack = {
  /** Left edge (from the carcass) and the board it lies on. */
  x: number;
  y: number;
  width: number;
  /** Folded linen from the bottom up. */
  layers: readonly string[];
};

const STACKS: readonly Stack[] = [
  {
    x: 5,
    y: 72,
    width: 13,
    layers: ["fill-schiefer", "fill-linie", "fill-schiefer", "fill-weiss"],
  },
  {
    x: 20,
    y: 72,
    width: 13,
    layers: ["fill-tannengruen", "fill-moos", "fill-tannengruen"],
  },
  {
    x: 5,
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
    x: 20,
    y: 98,
    width: 13,
    layers: ["fill-werkstatt", "fill-schiefer", "fill-werkstatt"],
  },
  {
    x: 5,
    y: 122,
    width: 15,
    layers: ["fill-linie", "fill-tannengruen", "fill-linie", "fill-weiss"],
  },
];
const LAYER = 3.2;

/** A pile of folded linen on a shelf, every layer a little off the one below. */
function Linen({ x, y, width, layers }: Stack) {
  return (
    <g>
      <FloorShadow y={y} x={[LEFT + x - 1, LEFT + x + width + 2]} z={[4, 23]} />
      {layers
        .map((fill, index) => ({
          fill,
          top: y - LAYER * (index + 1),
          shift: (index % 2) * 0.6,
        }))
        .map((layer) => (
          <Box
            key={layer.top}
            at={[LEFT + x + layer.shift, layer.top, 6]}
            size={[width - 0.6, LAYER, 15]}
            fill={layer.fill}
          />
        ))}
    </g>
  );
}

/** A beech box with a grip hole, on the top shelf. */
function StorageBox() {
  const x = LEFT + 6;
  return (
    <g>
      <FloorShadow y={46} x={[x - 2, x + 25]} z={[6, 28]} />
      <Box
        at={[x, 36, 8]}
        size={[22, 10, 18]}
        fill="fill-holz-hell"
        grain="x"
        seed={20}
      />
      <Flat
        points={[
          [x + 8, 38.6, 8],
          [x + 14, 38.6, 8],
          [x + 14.8, 39.4, 8],
          [x + 14, 40.2, 8],
          [x + 8, 40.2, 8],
          [x + 7.2, 39.4, 8],
        ]}
        className="fill-graphit/60"
      />
      <Line
        points={[
          [x + 0.4, 37.4, 8],
          [x + 21.6, 37.4, 8],
        ]}
        className="stroke-holz-dunkel/40"
      />
    </g>
  );
}

/** A woven basket on the bottom, and a small walnut box on the shelf above. */
function Baskets() {
  const x = LEFT + 6;
  return (
    <g>
      <FloorShadow y={146} x={[x - 2, x + 28]} z={[4, 28]} />
      <Box
        at={[x, 134, 7]}
        size={[25, 12, 19]}
        fill="fill-holz-hell"
        seed={24}
      />
      <Box
        at={[x - 0.2, 134, 6.8]}
        size={[25.4, 1.6, 19.4]}
        fill="fill-holz"
        hide={["top"]}
      />
      {[137.4, 139.6, 141.8, 144].map((weave) => (
        <Line
          key={weave}
          points={[
            [x + 0.6, weave, 7],
            [x + 24.4, weave, 7],
          ]}
          className="stroke-holz-dunkel/35"
        />
      ))}
      <FloorShadow y={122} x={[LEFT + 21, LEFT + 36]} z={[8, 24]} />
      <Box
        at={[LEFT + 23, 116, 10]}
        size={[11, 6, 12]}
        fill="fill-holz-dunkel"
        grain="x"
        seed={26}
      />
      <Line
        points={[
          [LEFT + 23.3, 117.6, 10],
          [LEFT + 33.7, 117.6, 10],
        ]}
        className="stroke-graphit/30"
      />
    </g>
  );
}

/** A bar handle of steel on two posts, with its shadow on the door. */
function Handle({ x }: { x: number }) {
  return (
    <g>
      <Flat
        points={[
          [x + 1.2, 70.4, -2],
          [x + 2.8, 71.8, -2],
          [x + 2.8, 95, -2],
          [x + 1.2, 93.6, -2],
        ]}
        className="fill-graphit/20"
      />
      {[71, 90.4].map((post) => (
        <Box
          key={post}
          at={[x + 0.2, post, -4.4]}
          size={[1, 1.2, 2.4]}
          fill="fill-graphit"
          metal
        />
      ))}
      <Box
        at={[x, 69, -5.6]}
        size={[1.4, 24, 1.2]}
        fill="fill-schiefer"
        metal
      />
    </g>
  );
}

/** The open door: its inside with three cup hinges, its edges. */
function OpenDoor() {
  const w = DOOR_WIDTH;
  const inside: readonly [Point, Point, Point, Point] = [
    turned(0, 0, DOOR_TOP),
    turned(w, 0, DOOR_TOP),
    turned(w, 0, DOOR_BOTTOM),
    turned(0, 0, DOOR_BOTTOM),
  ];
  return (
    <g>
      <Flat
        points={[
          turned(0, 0, FLOOR_Y),
          turned(w, 0, FLOOR_Y),
          turned(w + 1, 4, FLOOR_Y),
          turned(0, 4, FLOOR_Y),
        ]}
        className="fill-graphit/10"
      />
      <Face
        corners={inside}
        fill="fill-holz"
        facing="side"
        grain="ad"
        seed={90}
      />
      {HINGES.map((hinge) => (
        <g key={hinge}>
          <FaceSpot
            corners={inside}
            at={[2.6, hinge - DOOR_TOP]}
            r={[1.9, 1.9]}
            className="fill-schiefer"
          />
          <FaceSpot
            corners={inside}
            at={[2.6, hinge - DOOR_TOP]}
            r={[1.3, 1.3]}
            className="fill-graphit/70"
          />
          <Flat
            points={[
              turned(-0.4, 0.3, hinge - 0.9),
              turned(2.6, 0.3, hinge - 0.9),
              turned(2.6, 0.3, hinge + 0.9),
              turned(-0.4, 0.3, hinge + 0.9),
            ]}
            className="fill-schiefer"
          />
          <Flat
            points={[
              turned(-0.4, 0.3, hinge - 0.9),
              turned(2.6, 0.3, hinge - 0.9),
              turned(2.6, 0.3, hinge + 0.9),
              turned(-0.4, 0.3, hinge + 0.9),
            ]}
            className={paint("metal")}
          />
        </g>
      ))}
      <Face
        corners={[
          turned(w, -2, DOOR_TOP),
          turned(w, 0, DOOR_TOP),
          turned(w, 0, DOOR_BOTTOM),
          turned(w, -2, DOOR_BOTTOM),
        ]}
        fill="fill-holz"
      />
      <Face
        corners={[
          turned(0, -2, DOOR_TOP),
          turned(w, -2, DOOR_TOP),
          turned(w, 0, DOOR_TOP),
          turned(0, 0, DOOR_TOP),
        ]}
        fill="fill-holz"
        facing="top"
      />
    </g>
  );
}

/**
 * The inside: back and walls in beech, shelves on pins, folded linen, a
 * box with a grip hole, a basket and a small box.
 */
function Inside() {
  const [left, top, right, bottom] = OPENING;
  return (
    <g>
      <Recess opening={OPENING} depth={DEPTH - 2} fill="fill-holz-hell" />
      {HINGES.map((hinge) => (
        <Flat
          key={hinge}
          points={[
            [left, hinge - 1.2, 1.5],
            [left, hinge - 1.2, 6],
            [left, hinge + 1.2, 6],
            [left, hinge + 1.2, 1.5],
          ]}
          className="fill-schiefer"
        />
      ))}
      {SHELVES.map((shelf, index) => (
        <g key={shelf}>
          {[4, 28].map((pin) => {
            const [cx, cy] = project([left, shelf + SHELF + 0.6, pin]);
            return (
              <circle
                key={pin}
                cx={cx}
                cy={cy}
                r={0.4}
                className="fill-graphit/50"
              />
            );
          })}
          <Box
            at={[left, shelf, 1]}
            size={[right - left, SHELF, DEPTH - 3]}
            fill="fill-holz-hell"
            grain="x"
            hide={["side"]}
            seed={10 + index}
          />
          <Flat
            points={[
              [left, shelf + SHELF, 1],
              [right, shelf + SHELF, 1],
              [right, shelf + SHELF + 4, 1],
              [left, shelf + SHELF + 4, 1],
            ]}
            className={paint("occlusion")}
          />
        </g>
      ))}
      <Flat
        points={[
          [left, bottom, 0],
          [right, bottom, 0],
          [right, bottom - 3, 0],
          [left, bottom - 3, 0],
        ]}
        className="fill-graphit/5"
      />
      <StorageBox />
      {STACKS.map((stack) => (
        <Linen key={`${stack.x}-${stack.y}`} {...stack} />
      ))}
      <Baskets />
      <Flat
        points={[
          [left, top, 0],
          [left + 3, top, 0],
          [left + 3, bottom, 0],
          [left, bottom, 0],
        ]}
        className={paint("cast")}
      />
    </g>
  );
}

/** The front edges of the carcass round the open compartment. */
function Frame() {
  const [left, top, right, bottom] = OPENING;
  const edges: readonly (readonly [Point, Point, Point, Point])[] = [
    [
      [LEFT, TOP, 0],
      [left, TOP, 0],
      [left, BOTTOM, 0],
      [LEFT, BOTTOM, 0],
    ],
    [
      [left, TOP, 0],
      [right + 1, TOP, 0],
      [right + 1, top, 0],
      [left, top, 0],
    ],
    [
      [left, bottom, 0],
      [right + 1, bottom, 0],
      [right + 1, BOTTOM, 0],
      [left, BOTTOM, 0],
    ],
    [
      [right, top, 0],
      [right + 1, top, 0],
      [right + 1, bottom, 0],
      [right, bottom, 0],
    ],
  ];
  return (
    <g>
      {edges.map((corners) => (
        <Face key={corners[0].join("-")} corners={corners} fill="fill-holz" />
      ))}
    </g>
  );
}

/** A dimension line (Maßlinie) up the left side, without numbers. */
function Dimension() {
  const x = 5;
  const ends = [TOP - 3, FLOOR_Y] as const;
  return (
    <g className="fill-none stroke-schiefer @max-xs:hidden">
      <line x1={x} y1={ends[0] - 2} x2={x} y2={ends[1] + 2} />
      {ends.map((end) => (
        <g key={end}>
          <line x1={x - 2.5} y1={end} x2={x + 2.5} y2={end} />
          <line x1={x - 1.4} y1={end + 1.4} x2={x + 1.4} y2={end - 1.4} />
        </g>
      ))}
    </g>
  );
}

/**
 * Schränke & Möbel, in relief: a built-in wardrobe in oak with three doors
 * against the wall, the left one wide open on its cup hinges. Inside,
 * beech shelves on pins with folded linen, a box with a grip hole, a
 * basket and a small walnut box; outside, steel bar handles on posts,
 * joints between the doors, a recessed walnut plinth, a top board, soft
 * shadows on the wall and the floor, a dimension line. Straight lines, as
 * the company builds.
 */
export function SchrankRelief() {
  return (
    <>
      <ReliefFloor surface="bg-holz-hell floor-boards" />
      <ReliefStage
        size={VIEW}
        maxWidth={84}
        maxHeight={78}
        wallLine={WALL_LINE}
        center={48}
      >
        <Flat
          points={[
            [RIGHT, TOP - 3, DEPTH],
            [RIGHT + 13, TOP + 6, DEPTH],
            [RIGHT + 13, FLOOR_Y, DEPTH],
            [RIGHT, FLOOR_Y, DEPTH],
          ]}
          className={paint("cast")}
        />
        <FloorShadow
          y={FLOOR_Y}
          x={[LEFT - 6, RIGHT + 10]}
          z={[-8, DEPTH + 4]}
        />
        <FloorShadow y={FLOOR_Y} x={[LEFT, RIGHT + 2]} z={[1, 7]} />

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
            [RIGHT - 3, BOTTOM + 5, 4],
            [LEFT + 3, BOTTOM + 5, 4],
          ]}
          className={paint("occlusion")}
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
        <Inside />
        <Frame />

        {CLOSED_DOORS.map((door, index) => (
          <g key={door}>
            <Box
              at={[door, DOOR_TOP, -2]}
              size={[DOOR_WIDTH, DOOR_BOTTOM - DOOR_TOP, 2]}
              fill="fill-holz"
              grain="y"
              seed={30 + index * 3}
            />
            <Handle x={door + 2.4} />
          </g>
        ))}
        <Box
          at={[LEFT - 1, TOP - 3, -1]}
          size={[WIDTH + 2, 3, DEPTH + 1]}
          fill="fill-holz"
          grain="x"
          seed={40}
        />
        <Flat
          points={[
            [LEFT, TOP, -1],
            [RIGHT, TOP, -1],
            [RIGHT, TOP + 3, -1],
            [LEFT, TOP + 3, -1],
          ]}
          className={paint("occlusion")}
        />
        <OpenDoor />
        <Dimension />
      </ReliefStage>
      <ReliefVignette />
    </>
  );
}
