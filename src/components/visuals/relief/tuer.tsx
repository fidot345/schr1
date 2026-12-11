import { Daylight } from "../parts";
import {
  Box,
  DEPTH_X,
  DEPTH_Y,
  Face,
  Flat,
  FloorShadow,
  Line,
  type Point,
  paint,
  ReliefFloor,
  ReliefStage,
  ReliefVignette,
  Screw,
} from "./solid";

/** The drawing, 92 x 116 units: 2 cm a unit. */
const VIEW = [92, 116] as const;
/** The floor; the wall stands at z = 0, the door in it. */
const FLOOR_Y = 110;
const WALL_LINE = VIEW[1] - FLOOR_Y;

/** The leaf: left edge, width, top; its face a little behind the casing. */
const LEFT = 26;
const LEAF = 44;
const RIGHT = LEFT + LEAF;
const TOP = 10;
const LEAF_Z = -0.8;
/** The casing (Bekleidung) round the opening, mitred at the top corners. */
const CASING = 4;
const CASING_Z = -2.4;

/**
 * Frame and panels (Rahmen und Füllungen): two stiles from top to bottom,
 * rails between them, four horizontal panels set back in the frame.
 */
const STILE = 7;
const RAILS = [
  [TOP, TOP + 7],
  [TOP + 23.75, TOP + 28.75],
  [TOP + 45.5, TOP + 50.5],
  [TOP + 67.25, TOP + 72.25],
  [TOP + 89, FLOOR_Y],
] as const;
const PANEL_DEPTH = 1.6;
const BEVEL = 3;

/** The handle at the height of a hand, on the right stile. */
const HANDLE: Point = [RIGHT - STILE / 2, FLOOR_Y - 52.5, LEAF_Z];
const HINGES = [TOP + 12, FLOOR_Y - 20] as const;

/** A face of the leaf in its own plane, from screen-like x and y. */
const rect = (
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  z: number,
): readonly [Point, Point, Point, Point] => [
  [x0, y0, z],
  [x1, y0, z],
  [x1, y1, z],
  [x0, y1, z],
];

/**
 * A raised panel (Füllung mit Abplattung) set back in its opening: the
 * flat field in the middle, four bevels round it that take the light by
 * their slope, and the inner edges of the frame: the left one in shade,
 * the bottom one lit. The rails and stiles are drawn over it afterwards,
 * so its top and right edges disappear behind them, as in the real door.
 */
function Panel({ top, bottom }: { top: number; bottom: number }) {
  const l = LEFT + STILE;
  const r = RIGHT - STILE;
  const z = LEAF_Z + PANEL_DEPTH;
  const w = BEVEL;
  const bevels: readonly {
    corners: readonly [Point, Point, Point, Point];
    light: string;
  }[] = [
    {
      corners: [
        [l, top, z],
        [r, top, z],
        [r - w, top + w, z],
        [l + w, top + w, z],
      ],
      light: paint("top"),
    },
    {
      corners: [
        [l, top, z],
        [l + w, top + w, z],
        [l + w, bottom - w, z],
        [l, bottom, z],
      ],
      light: "fill-weiss/15",
    },
    {
      corners: [
        [r, top, z],
        [r, bottom, z],
        [r - w, bottom - w, z],
        [r - w, top + w, z],
      ],
      light: paint("side"),
    },
    {
      corners: [
        [l, bottom, z],
        [l + w, bottom - w, z],
        [r - w, bottom - w, z],
        [r, bottom, z],
      ],
      light: "fill-graphit/20",
    },
  ];
  return (
    <g>
      <Face
        corners={rect(l + w, top + w, r - w, bottom - w, z)}
        fill="fill-holz"
        grain="ab"
        seed={Math.round(top)}
      />
      {bevels.map(({ corners, light }) => (
        <g key={light}>
          <Flat points={corners} className="fill-holz" />
          <Flat points={corners} className={`${light} stroke-graphit/30`} />
        </g>
      ))}
      <Flat
        points={rect(l, top, r, top + 4, z)}
        className={paint("occlusion")}
      />
      <Face
        corners={[
          [l, top, LEAF_Z],
          [l, top + PANEL_DEPTH * DEPTH_Y, z],
          [l, bottom, z],
          [l, bottom, LEAF_Z],
        ]}
        fill="fill-holz"
        facing="side"
        edge={false}
      />
      <Face
        corners={[
          [l, bottom, LEAF_Z],
          [l, bottom, z],
          [r - PANEL_DEPTH * DEPTH_X, bottom, z],
          [r, bottom, LEAF_Z],
        ]}
        fill="fill-holz"
        facing="top"
        edge={false}
      />
    </g>
  );
}

/** The leaf: panels first, then stiles and rails over their edges. */
function Leaf() {
  return (
    <g>
      <Flat
        points={rect(LEFT, TOP, RIGHT, FLOOR_Y, LEAF_Z)}
        className="fill-holz-dunkel"
      />
      {RAILS.slice(0, -1).map(([, top], index) => (
        <Panel key={top} top={top} bottom={RAILS[index + 1][0]} />
      ))}
      {RAILS.map(([top, bottom], index) => (
        <Face
          key={top}
          corners={rect(LEFT + STILE, top, RIGHT - STILE, bottom, LEAF_Z)}
          fill="fill-holz"
          grain="ab"
          knots={index === 4 ? 1 : 0}
          seed={10 + index * 3}
        />
      ))}
      {[LEFT, RIGHT - STILE].map((x, index) => (
        <Face
          key={x}
          corners={rect(x, TOP, x + STILE, FLOOR_Y, LEAF_Z)}
          fill="fill-holz"
          grain="ad"
          knots={index}
          seed={30 + index * 3}
        />
      ))}
      <Flat
        points={rect(LEFT, TOP, RIGHT, TOP + 5, LEAF_Z)}
        className={paint("occlusion")}
      />
    </g>
  );
}

/** A lever handle of steel on a round rose, a key rose below, its shadow. */
function Handle() {
  const [x, y, z] = HANDLE;
  return (
    <g>
      <Flat
        points={[
          [x - 10, y + 2.2, z],
          [x + 1.4, y + 2.2, z],
          [x + 2.4, y + 3.8, z],
          [x - 9, y + 3.8, z],
        ]}
        className="fill-graphit/20"
      />
      <Screw at={[x, y, z - 0.2]} r={2.3} slot={false} />
      <Screw at={[x, y + 9, z - 0.2]} r={1.7} slot={false} />
      <Flat
        points={[
          [x - 0.3, y + 8.6, z - 0.4],
          [x + 0.3, y + 8.6, z - 0.4],
          [x + 0.5, y + 10.2, z - 0.4],
          [x - 0.5, y + 10.2, z - 0.4],
        ]}
        className="fill-graphit"
      />
      <Box
        at={[x - 0.6, y - 0.6, z - 3.6]}
        size={[1.2, 1.2, 3.4]}
        fill="fill-schiefer"
        metal
      />
      <Box
        at={[x - 11, y - 0.8, z - 4.4]}
        size={[11.6, 1.6, 1.4]}
        fill="fill-schiefer"
        metal
      />
    </g>
  );
}

/** Two hinges (Bänder) on the left: a knuckle of steel with a cap at each end. */
function Hinges() {
  return (
    <g>
      {HINGES.map((y) => (
        <g key={y}>
          <Box
            at={[LEFT - 0.7, y, CASING_Z - 1]}
            size={[1.4, 7, 1.4]}
            fill="fill-schiefer"
            metal
          />
          {[y - 0.6, y + 7].map((cap) => (
            <Box
              key={cap}
              at={[LEFT - 0.5, cap, CASING_Z - 0.9]}
              size={[1, 0.6, 1.2]}
              fill="fill-graphit"
              metal
            />
          ))}
        </g>
      ))}
    </g>
  );
}

/**
 * The casing in walnut, mitred at the top corners, with a groove along
 * each board; its inner edge on the left shows the depth to the leaf.
 */
function Casing() {
  const outer = CASING;
  const z = CASING_Z;
  const boards: readonly {
    corners: readonly [Point, Point, Point, Point];
    grain: "ab" | "ad";
    groove: readonly Point[];
  }[] = [
    {
      corners: [
        [LEFT - outer, TOP - outer, z],
        [LEFT, TOP, z],
        [LEFT, FLOOR_Y, z],
        [LEFT - outer, FLOOR_Y, z],
      ],
      grain: "ad",
      groove: [
        [LEFT - 1.2, TOP - 1.2, z],
        [LEFT - 1.2, FLOOR_Y, z],
      ],
    },
    {
      corners: [
        [RIGHT + outer, TOP - outer, z],
        [RIGHT + outer, FLOOR_Y, z],
        [RIGHT, FLOOR_Y, z],
        [RIGHT, TOP, z],
      ],
      grain: "ab",
      groove: [
        [RIGHT + 1.2, TOP - 1.2, z],
        [RIGHT + 1.2, FLOOR_Y, z],
      ],
    },
    {
      corners: [
        [LEFT - outer, TOP - outer, z],
        [RIGHT + outer, TOP - outer, z],
        [RIGHT, TOP, z],
        [LEFT, TOP, z],
      ],
      grain: "ab",
      groove: [
        [LEFT - 1.2, TOP - 1.2, z],
        [RIGHT + 1.2, TOP - 1.2, z],
      ],
    },
  ];
  return (
    <g>
      <Face
        corners={[
          [LEFT, TOP, z],
          [LEFT, TOP, LEAF_Z],
          [LEFT, FLOOR_Y, LEAF_Z],
          [LEFT, FLOOR_Y, z],
        ]}
        fill="fill-holz-dunkel"
        facing="side"
      />
      {boards.map(({ corners, grain, groove }, index) => (
        <g key={corners[0].join("-")}>
          <Face
            corners={corners}
            fill="fill-holz-dunkel"
            grain={grain}
            seed={50 + index * 3}
          />
          <Line points={groove} className="stroke-graphit/40" />
        </g>
      ))}
      <Line
        points={[
          [LEFT - 0.9, TOP - 1.5, z],
          [RIGHT + 1.5, TOP - 1.5, z],
        ]}
        className="stroke-weiss/45"
      />
      <Face
        corners={[
          [LEFT - outer, TOP - outer, z],
          [RIGHT + outer, TOP - outer, z],
          [RIGHT + outer, TOP - outer, 0],
          [LEFT - outer, TOP - outer, 0],
        ]}
        fill="fill-holz-dunkel"
        facing="top"
      />
      <Face
        corners={[
          [RIGHT + outer, TOP - outer, z],
          [RIGHT + outer, TOP - outer, 0],
          [RIGHT + outer, FLOOR_Y, 0],
          [RIGHT + outer, FLOOR_Y, z],
        ]}
        fill="fill-holz-dunkel"
        facing="side"
      />
    </g>
  );
}

/** A light switch beside the door, at the height of the handle. */
function Switch() {
  const x = RIGHT + CASING + 6;
  const y = FLOOR_Y - 54;
  return (
    <g>
      <Flat
        points={rect(x + 0.8, y + 1, x + 5.4, y + 5.6, 0)}
        className="fill-graphit/15"
      />
      <Box at={[x, y, -0.8]} size={[4.6, 4.6, 0.8]} fill="fill-weiss" />
      <Box
        at={[x + 1.2, y + 1.2, -1.2]}
        size={[2.2, 2.2, 0.4]}
        fill="fill-weiss"
      />
    </g>
  );
}

/** A door stop on the floor, where the opened leaf would meet it. */
function DoorStop() {
  const x = LEFT - 14;
  const z = -10;
  return (
    <g>
      <FloorShadow y={FLOOR_Y} x={[x - 1.5, x + 4.5]} z={[z - 1.5, z + 4]} />
      <Box
        at={[x, FLOOR_Y - 2.4, z]}
        size={[2, 2.4, 2]}
        fill="fill-schiefer"
        metal
      />
      <Box
        at={[x - 0.1, FLOOR_Y - 3.6, z - 0.1]}
        size={[2.2, 1.2, 2.2]}
        fill="fill-graphit"
      />
    </g>
  );
}

/**
 * Low sun through a window to the left, out of the picture: four bright
 * panes on the wall and the door, the shadow of the window cross between
 * them. The panes keep their upright edges and slope down to the right,
 * as light falling from the top left does; a wider, fainter pane round
 * each softens its edge.
 */
const PANES = [
  [20, 32],
  [35, 47],
] as const;
const PANE_ROWS = [
  [12, 32],
  [35, 60],
] as const;
const SLOPE = 0.45;

function Sunlight() {
  return (
    <g>
      {PANES.flatMap(([x0, x1]) =>
        PANE_ROWS.map(([y0, y1]) => (
          <g key={`${x0}-${y0}`}>
            {[1, 0].map((soft) => (
              <Flat
                key={soft}
                points={[
                  [x0 - soft, y0 + x0 * SLOPE - soft, LEAF_Z],
                  [x1 + soft, y0 + x1 * SLOPE - soft, LEAF_Z],
                  [x1 + soft, y1 + x1 * SLOPE + soft, LEAF_Z],
                  [x0 - soft, y1 + x0 * SLOPE + soft, LEAF_Z],
                ]}
                className={soft ? "fill-weiss/10" : "fill-weiss/25"}
              />
            ))}
          </g>
        )),
      )}
      <Flat
        points={[
          [6, FLOOR_Y, -24],
          [34, FLOOR_Y, -24],
          [52, FLOOR_Y, -2],
          [24, FLOOR_Y, -2],
        ]}
        className="fill-weiss/20"
      />
    </g>
  );
}

/**
 * Türen, in relief: an oak door in a walnut casing, mitred at the top.
 * The leaf is frame and panels: two stiles, five rails and four raised
 * horizontal panels set back in the frame, each with its bevels in the
 * light. A lever handle of steel on a rose, a key rose, two hinges with
 * their knuckles, a light switch beside the door, a door stop on the
 * floor, low sun through a window on the wall, the door and the floor.
 */
export function TuerRelief() {
  return (
    <>
      <ReliefFloor surface="bg-holz floor-boards" />
      <ReliefStage
        size={VIEW}
        maxWidth={70}
        maxHeight={84}
        wallLine={WALL_LINE}
      >
        <Flat
          points={[
            [RIGHT + CASING, TOP - CASING + 2, 0],
            [RIGHT + CASING + 3, TOP - CASING + 4, 0],
            [RIGHT + CASING + 3, FLOOR_Y, 0],
            [RIGHT + CASING, FLOOR_Y, 0],
          ]}
          className={paint("cast")}
        />
        <Flat
          points={[
            [LEFT - CASING, TOP - CASING, 0],
            [RIGHT + CASING + 2, TOP - CASING, 0],
            [RIGHT + CASING + 2, TOP - CASING + 3, 0],
            [LEFT - CASING, TOP - CASING + 3, 0],
          ]}
          className="fill-graphit/5"
        />
        <FloorShadow
          y={FLOOR_Y}
          x={[LEFT - CASING - 2, RIGHT + CASING + 3]}
          z={[-4, 0]}
        />
        <Leaf />
        <Casing />
        <Hinges />
        <Handle />
        <Switch />
        <DoorStop />
        <Sunlight />
      </ReliefStage>
      <Daylight />
      <ReliefVignette />
    </>
  );
}
