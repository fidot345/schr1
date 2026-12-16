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
  project,
  ring,
  Screw,
  Soft,
  Through,
} from "./solid";
import { Shoes } from "./things";

/** The parts of the drawing, in its units. */
function Drawing() {
  return (
    <>
      <Roof />
      <Flat
        points={[
          [RIGHT, HIGH, WALL],
          [RIGHT + 12, HIGH + 8, WALL],
          [RIGHT + 12, FLOOR_Y, WALL],
          [RIGHT, FLOOR_Y, WALL],
        ]}
        className={paint("cast")}
      />
      <DressingTable />
      <FloorShadow y={FLOOR_Y} x={[LEFT, RIGHT + 10]} z={[-9, WALL + 4]} />
      <FloorShadow y={FLOOR_Y} x={[LEFT, RIGHT + 2]} z={[1, 7]} />
      <Carcass />
      <Shelves />
      <HangingRail />
      <Edges />
      <Fronts />
      <Timber />
      <Stool />
    </>
  );
}

/** The drawing, 200 x 138 units: 2 cm a unit. */
const VIEW = [200, 138] as const;
/** The floor at the front (z = 0); the wardrobe stands against the wall. */
const FLOOR_Y = 132;
const WALL = 30;
const WALL_LINE = VIEW[1] - (FLOOR_Y - WALL * DEPTH_Y);

/**
 * The wardrobe runs from the low wall on the left up under the slope and on
 * under the flat ceiling: its top edge follows the roof.
 */
const LEFT = 14;
const RIGHT = 146;
const LOW = 86;
const HIGH = 14;
const BEND = 100;
const SLOPE = (LOW - HIGH) / (BEND - LEFT);
const PLINTH = 127;
/** The top edge of the wardrobe above x. */
const topAt = (x: number): number =>
  x < BEND ? LOW - (x - LEFT) * SLOPE : HIGH;

/** Drawers and a small door, open shelves, a hanging rail, two tall doors. */
const COLUMNS = [LEFT, 46, 74, 110, RIGHT] as const;
const BOARD = 1.6;
const JOINT = 0.5;
const FRONT = 1.4;

/** How far past the drawing the roof goes, for wide frames and a tilt. */
const FAR_LEFT = -220;
const FAR_RIGHT = 420;
const ABOVE = -90;

/** The beams: how thick, and how far before the wardrobe they stand. */
const BEAM = 10;
const BEAM_Z = -3;
/** How far up past the bend the rafter runs, out of the picture. */
const RIDGE = 120;

/**
 * The roof in section: everything above the slope and the flat ceiling, in
 * Linie. Behind the low wall on the left the slope runs on to the floor;
 * the space between (Abseite) is a little lighter.
 */
function Roof() {
  const outline: Point[] = [
    [FAR_LEFT, ABOVE, 0],
    [FAR_RIGHT, ABOVE, 0],
    [FAR_RIGHT, HIGH, 0],
    [BEND, HIGH, 0],
    [LEFT, LOW, 0],
    [LEFT, FLOOR_Y, 0],
    [FAR_LEFT, FLOOR_Y, 0],
  ];
  return (
    <g>
      <Flat points={outline} className="fill-linie" />
      <Flat
        points={[
          [LEFT, LOW, 0],
          [LEFT, FLOOR_Y, 0],
          [LEFT - (FLOOR_Y - LOW) / SLOPE, FLOOR_Y, 0],
        ]}
        className="fill-weiss/60"
      />
      <Line
        points={[
          [LEFT, LOW, 0],
          [LEFT, FLOOR_Y, 0],
          [FAR_LEFT, FLOOR_Y, 0],
        ]}
        className="stroke-feldrand"
      />
    </g>
  );
}

/**
 * The timber of the roof in oak, before the wardrobe: the rafter (Sparren)
 * along the slope, cut level on the floor, the tie beam (Kehlbalken) under
 * the flat ceiling, the head of the purlin (Pfette) under the rafter, with
 * its rings.
 */
function Timber() {
  // A point of the rafter: along its lower edge from the bend, and up.
  const run = Math.hypot(1, SLOPE);
  const at = (along: number, up: number): Point => [
    BEND + along / run - (up * SLOPE) / run,
    HIGH - (along * SLOPE) / run - up / run,
    BEAM_Z,
  ];
  /** Where a line of the rafter, this far up from its lower edge, meets the floor. */
  const foot = (up: number): Point =>
    at((-(FLOOR_Y - HIGH + up / run) * run) / SLOPE, up);
  return (
    <g>
      <Face
        corners={[
          [BEND, HIGH - BEAM, BEAM_Z],
          [FAR_RIGHT, HIGH - BEAM, BEAM_Z],
          [FAR_RIGHT, HIGH, BEAM_Z],
          [BEND, HIGH, BEAM_Z],
        ]}
        fill="fill-holz"
        grain="ab"
        knots={3}
        seed={70}
      />
      <Line
        points={[
          [BEND, HIGH - BEAM + 0.5, BEAM_Z],
          [FAR_RIGHT, HIGH - BEAM + 0.5, BEAM_Z],
        ]}
        className="stroke-weiss/45"
      />
      <Flat
        points={[
          [BEND, HIGH, BEAM_Z],
          [RIGHT, HIGH, BEAM_Z],
          [RIGHT, HIGH + 4, BEAM_Z],
          [BEND, HIGH + 4, BEAM_Z],
        ]}
        className={paint("occlusion")}
      />
      <Box
        at={[LEFT - 11.5, LOW + 3, BEAM_Z]}
        size={[10, 10, 3]}
        fill="fill-holz"
        grain="z"
        seed={76}
      />
      <Face
        corners={[foot(BEAM), at(RIDGE, BEAM), at(RIDGE, 0), foot(0)]}
        fill="fill-holz"
        grain="ab"
        knots={3}
        seed={73}
      />
      <Line
        points={[foot(BEAM - 0.5), at(RIDGE, BEAM - 0.5)]}
        className="stroke-weiss/45"
      />
      {[
        [4.4, 3],
        [7.6, 6.6],
      ].map(([along, up]) => (
        <Screw
          key={along}
          at={at(along, up)}
          r={0.8}
          slot={false}
          className="fill-holz-dunkel"
        />
      ))}
    </g>
  );
}

/** The opening of a column in the front: under the slope, above a board. */
const openingOf = (column: number, bottom: number): Point[] => {
  const left = COLUMNS[column] + BOARD / 2;
  const right = COLUMNS[column + 1] - BOARD / 2;
  const bend: Point[] =
    left < BEND && right > BEND ? [[BEND, HIGH + BOARD, 0]] : [];
  return [
    [left, topAt(left) + BOARD, 0],
    ...bend,
    [right, topAt(right) + BOARD, 0],
    [right, bottom, 0],
    [left, bottom, 0],
  ];
};

/** The body: the plinth, the right side, the front edges behind the doors. */
function Carcass() {
  return (
    <g>
      <Box
        at={[LEFT - 1.2, PLINTH, 3]}
        size={[RIGHT - LEFT + 0.2, FLOOR_Y - PLINTH, WALL - 4]}
        fill="fill-schiefer"
        hide={["top"]}
      />
      <Flat
        points={[
          [LEFT, PLINTH, 3],
          [RIGHT - 1, PLINTH, 3],
          [RIGHT - 1, PLINTH + 3, 3],
          [LEFT, PLINTH + 3, 3],
        ]}
        className={paint("occlusion")}
      />
      <Face
        corners={[
          [RIGHT, HIGH, 0],
          [RIGHT, HIGH, WALL],
          [RIGHT, PLINTH, WALL],
          [RIGHT, PLINTH, 0],
        ]}
        fill="fill-weiss"
        facing="side"
      />
      <Flat
        points={[
          [LEFT, LOW, 0],
          [BEND, HIGH, 0],
          [RIGHT, HIGH, 0],
          [RIGHT, PLINTH, 0],
          [LEFT, PLINTH, 0],
        ]}
        className="fill-schiefer"
      />
    </g>
  );
}

/** The inside of an open column: ceiling, back, left wall and bottom. */
function Inside({ column, bottom }: { column: number; bottom: number }) {
  const opening = openingOf(column, bottom);
  const left = COLUMNS[column] + BOARD / 2;
  const right = COLUMNS[column + 1] - BOARD / 2;
  const back = WALL - 2;
  const deep = (points: readonly Point[]): Point[] =>
    points.map(([x, y]) => [x, y, back]);
  const faces: readonly { points: readonly Point[]; shade: string }[] = [
    { points: deep(opening), shade: "fill-graphit/15" },
    {
      points: [
        [left, HIGH, 0],
        [left, HIGH, back],
        [left, bottom, back],
        [left, bottom, 0],
      ],
      shade: "fill-graphit/25",
    },
    {
      points: [
        [left, bottom, back],
        [right, bottom, back],
        [right, bottom, 0],
        [left, bottom, 0],
      ],
      shade: "fill-graphit/5",
    },
  ];
  return (
    <g>
      <Flat points={opening} className="fill-feldrand" />
      {faces.map(({ points, shade }) => (
        <g key={shade}>
          <Through opening={opening} points={points} className="fill-weiss" />
          <Through
            opening={opening}
            points={points}
            className={`${shade} stroke-graphit/30`}
          />
        </g>
      ))}
    </g>
  );
}

/** A board across an open column, cut where the opening ends on the right. */
function Board({ column, y }: { column: number; y: number }) {
  const left = COLUMNS[column] + BOARD / 2;
  const right = COLUMNS[column + 1] - BOARD / 2;
  return (
    <g>
      <Through
        opening={[
          [left, 0, 0],
          [right, 0, 0],
          [right, FLOOR_Y, 0],
          [left, FLOOR_Y, 0],
        ]}
        points={[
          [left, y, WALL - 2],
          [right, y, WALL - 2],
          [right, y, 0.5],
          [left, y, 0.5],
        ]}
        className="fill-weiss stroke-graphit/30"
      />
      <Box
        at={[left, y, 0.5]}
        size={[right - left, BOARD, 1]}
        fill="fill-weiss"
        hide={["top", "side"]}
      />
      <Flat
        points={[
          [left, y + BOARD, 0.5],
          [right, y + BOARD, 0.5],
          [right, y + BOARD + 5, 0.5],
          [left, y + BOARD + 5, 0.5],
        ]}
        className={paint("occlusion")}
      />
    </g>
  );
}

const SHELF_COLUMN = 1;
const SHELVES = [64, 81, 97, 112] as const;
const LAYER = 2.8;

type Pile = { x: number; y: number; width: number; layers: readonly string[] };

const PILES: readonly Pile[] = [
  {
    x: 49,
    y: 81,
    width: 10,
    layers: ["fill-schiefer", "fill-linie", "fill-weiss"],
  },
  {
    x: 60.5,
    y: 81,
    width: 8,
    layers: ["fill-tannengruen", "fill-moos", "fill-tannengruen"],
  },
  {
    x: 49,
    y: 97,
    width: 10,
    layers: ["fill-werkstatt", "fill-weiss", "fill-werkstatt"],
  },
];

/** Folded things on a shelf, every layer a little off the one below. */
function Folded({ x, y, width, layers }: Pile) {
  return (
    <g>
      <FloorShadow y={y} x={[x - 1, x + width + 2]} z={[4, 20]} />
      {layers
        .map((fill, index) => ({
          fill,
          top: y - LAYER * (index + 1),
          shift: (index % 2) * 0.5,
        }))
        .map((layer) => (
          <Box
            key={layer.top}
            at={[x + layer.shift, layer.top, 5]}
            size={[width - 0.5, LAYER, 13]}
            fill={layer.fill}
          />
        ))}
    </g>
  );
}

/** The open shelves under the slope: a box, folded things, shoes. */
function Shelves() {
  return (
    <g>
      <Inside column={SHELF_COLUMN} bottom={PLINTH - 1} />
      {SHELVES.map((y) => (
        <Board key={y} column={SHELF_COLUMN} y={y} />
      ))}
      <FloorShadow y={64} x={[55, 72]} z={[4, 22]} />
      <Box
        at={[57, 57, 6]}
        size={[11, 7, 12]}
        fill="fill-holz-hell"
        grain="x"
        seed={20}
      />
      <Line
        points={[
          [57.3, 58.8, 6],
          [67.7, 58.8, 6],
        ]}
        className="stroke-holz-dunkel/40"
      />
      {PILES.map((pile) => (
        <Folded key={`${pile.x}-${pile.y}`} {...pile} />
      ))}
      <FloorShadow y={97} x={[60, 72]} z={[4, 20]} />
      <Box
        at={[61, 89, 6]}
        size={[8, 8, 10]}
        fill="fill-holz-dunkel"
        grain="x"
        seed={24}
      />
      <Shoes at={[50, 112, 4]} fill="fill-holz-dunkel" />
      <Shoes at={[61.6, 112, 4]} fill="fill-graphit" />
      <Shoes at={[50, PLINTH - 1, 4]} fill="fill-tannengruen" />
      <Shoes at={[61.6, PLINTH - 1, 4]} fill="fill-werkstatt" />
    </g>
  );
}

const RAIL_COLUMN = 2;
const RAIL = { y: 41, z: 15 } as const;
/** Where the open part of the rail column ends: two drawers stand below. */
const RAIL_BOTTOM = 101;

/** What hangs on the rail: its x, its length, its cloth. */
const CLOTHES = [
  [78, 44, "fill-schiefer"],
  [81.4, 40, "fill-weiss"],
  [84.8, 46, "fill-tannengruen"],
  [88.2, 40, "fill-linie"],
  [91.6, 48, "fill-holz-dunkel"],
  [95, 38, "fill-moos"],
  [98.4, 43, "fill-werkstatt"],
] as const;

/**
 * A garment on its hanger, edge on to the front as it hangs on a rail: the
 * sleeve at the front, the shoulders sloping down from the hook.
 */
function Garment({ x, long, fill }: { x: number; long: number; fill: string }) {
  const { y, z } = RAIL;
  const top = y + 3;
  const front = z - 10;
  const back = z + 9;
  return (
    <g>
      <Line
        points={[
          [x, y - 0.8, z],
          [x, top, z],
        ]}
        className="stroke-graphit/70"
      />
      <Soft
        points={[
          [x, top, z - 2],
          [x, top, z + 2],
          [x, top + 3, back],
          [x, top + 3, back],
          [x, top + long, back],
          [x, top + long, back],
          [x, top + long, front],
          [x, top + long, front],
          [x, top + 5, front],
          [x, top + 3, front + 2],
        ]}
        fill={fill}
        light="side"
      />
      <Soft
        points={[
          [x - 2.4, top + 6, front],
          [x - 1.6, top + 3.6, front],
          [x, top + 4, front],
          [x, top + 5, front],
          [x, top + long, front],
          [x, top + long, front],
          [x - 2.6, top + long, front],
          [x - 2.6, top + long, front],
        ]}
        fill={fill}
      />
      <Line
        points={[
          [x - 1.2, top + 9, front],
          [x - 1.4, top + long - 1, front],
        ]}
        className="stroke-graphit/30"
      />
    </g>
  );
}

/** The rail of steel with clothes, a box on the bottom. */
function HangingRail() {
  const left = COLUMNS[RAIL_COLUMN] + BOARD / 2;
  const right = COLUMNS[RAIL_COLUMN + 1] - BOARD / 2;
  const { y, z } = RAIL;
  return (
    <g>
      <Inside column={RAIL_COLUMN} bottom={RAIL_BOTTOM} />
      <FloorShadow y={RAIL_BOTTOM} x={[left + 1, right - 4]} z={[3, 24]} />
      <Line
        points={[
          [left, y, z],
          [right - 6, y, z],
        ]}
        className="stroke-graphit/70"
      />
      <Line
        points={[
          [left, y - 0.6, z],
          [right - 6, y - 0.6, z],
        ]}
        className="stroke-linie"
      />
      {CLOTHES.map(([x, long, fill]) => (
        <Garment key={x} x={x} long={long} fill={fill} />
      ))}
    </g>
  );
}

/** The front edges of the boards round the open columns, in Weiß. */
function Edges() {
  const uprights = [COLUMNS[1], COLUMNS[2], COLUMNS[3]];
  return (
    <g>
      <Face
        corners={[
          [COLUMNS[1], topAt(COLUMNS[1]), 0],
          [BEND, HIGH, 0],
          [BEND, HIGH + BOARD, 0],
          [COLUMNS[1], topAt(COLUMNS[1]) + BOARD, 0],
        ]}
        fill="fill-weiss"
      />
      <Face
        corners={[
          [BEND, HIGH, 0],
          [COLUMNS[3], HIGH, 0],
          [COLUMNS[3], HIGH + BOARD, 0],
          [BEND, HIGH + BOARD, 0],
        ]}
        fill="fill-weiss"
      />
      {uprights.map((x) => (
        <Face
          key={x}
          corners={[
            [x - BOARD / 2, topAt(x - BOARD / 2) + BOARD, 0],
            [x + BOARD / 2, topAt(x + BOARD / 2) + BOARD, 0],
            [x + BOARD / 2, PLINTH, 0],
            [x - BOARD / 2, PLINTH, 0],
          ]}
          fill="fill-weiss"
        />
      ))}
      <Face
        corners={[
          [COLUMNS[1], PLINTH - 1, 0],
          [COLUMNS[2], PLINTH - 1, 0],
          [COLUMNS[2], PLINTH, 0],
          [COLUMNS[1], PLINTH, 0],
        ]}
        fill="fill-weiss"
      />
    </g>
  );
}

/** A knob turned in oak, on a front, with its shadow. */
function Knob({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <Soft
        points={ring([x + 1.1, y + 1.4, -FRONT], 1.5)}
        fill="fill-graphit/20"
        edge={false}
      />
      <Screw
        at={[x, y, -FRONT - 1.4]}
        r={1.3}
        slot={false}
        className="fill-holz"
      />
    </g>
  );
}

/** The drawers on the low side: top and bottom of each, left to right. */
const DRAWERS = [
  [0, 86.6, 99.6],
  [0, 100.1, 113.1],
  [0, 113.6, 126.6],
  [2, RAIL_BOTTOM + 0.4, 113.1],
  [2, 113.6, 126.6],
] as const;

/** The fronts in white lacquer: drawers, the small sloped door, tall doors. */
function Fronts() {
  const tall = (RIGHT - COLUMNS[3]) / 2;
  const small = COLUMNS[0] + JOINT;
  const smallRight = COLUMNS[1] - JOINT;
  return (
    <g>
      <Face
        corners={[
          [small, topAt(small) + 0.8, -FRONT],
          [smallRight, topAt(smallRight) + 0.8, -FRONT],
          [smallRight, 86.1, -FRONT],
          [small, 86.1, -FRONT],
        ]}
        fill="fill-weiss"
      />
      <Face
        corners={[
          [smallRight, topAt(smallRight) + 0.8, -FRONT],
          [smallRight, topAt(smallRight) + 0.8, 0],
          [smallRight, 86.1, 0],
          [smallRight, 86.1, -FRONT],
        ]}
        fill="fill-weiss"
        facing="side"
      />
      <Knob x={smallRight - 4} y={78} />
      {DRAWERS.map(([column, top, bottom]) => {
        const x = COLUMNS[column] + JOINT;
        const width = COLUMNS[column + 1] - COLUMNS[column] - 2 * JOINT;
        return (
          <g key={`${column}-${top}`}>
            <Box
              at={[x, top, -FRONT]}
              size={[width, bottom - top, FRONT]}
              fill="fill-weiss"
            />
            {[0.27, 0.73].map((share) => (
              <Knob
                key={share}
                x={x + width * share}
                y={(top + bottom) / 2 - 1}
              />
            ))}
          </g>
        );
      })}
      {[0, 1].map((door) => (
        <Box
          key={door}
          at={[COLUMNS[3] + JOINT + door * tall, HIGH + 0.8, -FRONT]}
          size={[tall - JOINT * 1.5, PLINTH - HIGH - 1.2, FRONT]}
          fill="fill-weiss"
        />
      ))}
      {[-3.4, 3.2].map((off) => (
        <Knob key={off} x={COLUMNS[3] + tall + off} y={78} />
      ))}
    </g>
  );
}

/** The dressing table beside the wardrobe: oak, a drawer, a round mirror. */
const TABLE = { left: 160, right: 190, top: 96, front: 13 } as const;

function DressingTable() {
  const { left, right, top, front } = TABLE;
  const mirror: Point = [(left + right) / 2, 68, WALL];
  const [mx, my] = project(mirror);
  const legs = [
    [left + 1, WALL - 4],
    [right - 3, WALL - 4],
    [left + 1, front + 1],
    [right - 3, front + 1],
  ] as const;
  return (
    <g>
      <Soft
        points={ring([mirror[0] + 2, mirror[1] + 2.4, WALL], 13)}
        fill="fill-graphit/15"
        edge={false}
      />
      <circle cx={mx} cy={my} r={13} className="fill-holz stroke-graphit/30" />
      <circle
        cx={mx}
        cy={my}
        r={11.6}
        className="fill-linie stroke-graphit/30"
      />
      <circle cx={mx} cy={my} r={11.6} className={paint("metal")} />
      <FloorShadow
        y={FLOOR_Y}
        x={[left - 3, right + 6]}
        z={[front - 5, WALL]}
      />
      {legs.map(([x, z], index) => (
        <Box
          key={`${x}-${z}`}
          at={[x, top + 2, z]}
          size={[2, FLOOR_Y - top - 2, 2]}
          fill="fill-holz"
          grain="y"
          seed={80 + index * 3}
        />
      ))}
      <Box
        at={[left + 1, top + 1.8, front + 1]}
        size={[right - left - 2, 7, WALL - front - 2]}
        fill="fill-holz"
        grain="x"
        hide={["top"]}
        seed={92}
      />
      <Box
        at={[left + 4, top + 2.6, front + 0.2]}
        size={[right - left - 8, 5.2, 1]}
        fill="fill-weiss"
        hide={["side"]}
      />
      <Screw
        at={[(left + right) / 2, top + 5.2, front - 0.6]}
        r={1}
        slot={false}
        className="fill-holz"
      />
      <Box
        at={[left, top, front]}
        size={[right - left, 1.8, WALL - front]}
        fill="fill-holz"
        grain="x"
        seed={95}
      />
      <FloorShadow
        y={top}
        x={[left + 3, left + 12]}
        z={[front + 5, WALL - 3]}
      />
      <Box
        at={[left + 4, top - 6, front + 8]}
        size={[4, 6, 4]}
        fill="fill-tannengruen"
      />
      <Box
        at={[left + 5.2, top - 7.6, front + 9.2]}
        size={[1.6, 1.6, 1.6]}
        fill="fill-holz-dunkel"
      />
      <Box
        at={[left + 9.6, top - 3.4, front + 7]}
        size={[3.6, 3.4, 3.6]}
        fill="fill-weiss"
      />
    </g>
  );
}

/** A stool in oak with a green cushion, before the table. */
function Stool() {
  const x = 163;
  const z = -7;
  const seat = FLOOR_Y - 22;
  return (
    <g>
      <FloorShadow y={FLOOR_Y} x={[x - 4, x + 23]} z={[z - 4, z + 17]} />
      {[
        [x + 0.6, z + 11],
        [x + 14.8, z + 11],
        [x + 0.6, z + 0.6],
        [x + 14.8, z + 0.6],
      ].map(([lx, lz], index) => (
        <Box
          key={`${lx}-${lz}`}
          at={[lx, seat + 2, lz]}
          size={[1.6, FLOOR_Y - seat - 2, 1.6]}
          fill="fill-holz"
          grain="y"
          seed={110 + index * 3}
        />
      ))}
      <Box
        at={[x, seat, z]}
        size={[17, 2.2, 13.4]}
        fill="fill-holz"
        grain="x"
        seed={124}
      />
      <Box
        at={[x + 0.8, seat - 2.4, z + 0.6]}
        size={[15.4, 2.4, 12]}
        fill="fill-tannengruen"
      />
    </g>
  );
}

/**
 * Einbauschrank unter der Dachschräge, in relief: a built-in wardrobe in
 * white lacquer whose top edge follows the roof. On the low side three
 * drawers and a small sloped door, then open shelves with folded things and
 * shoes, a rail with clothes over two drawers, two tall doors under the
 * flat ceiling; knobs turned in oak. Above, the roof in section with its
 * rafter, tie beam and purlin. Beside it a dressing table in oak with a
 * round mirror and a stool.
 */
export const dachschraege: Motif = {
  floor: "boards",
  size: VIEW,
  maxWidth: 104,
  maxHeight: 88,
  wallLine: WALL_LINE,
  center: 49,
  bounds: [FAR_LEFT - 2, ABOVE - 2, FAR_RIGHT + 2, 140],
  Drawing,
};
