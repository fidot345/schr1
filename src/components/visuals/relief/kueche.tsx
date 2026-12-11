import {
  Box,
  DEPTH_Y,
  Flat,
  FloorShadow,
  Line,
  type Point,
  paint,
  project,
  ReliefFloor,
  ReliefStage,
  ReliefVignette,
  Screw,
} from "./solid";

/** The drawing, 184 x 132 units: 2 cm a unit. */
const VIEW = [184, 132] as const;
/** The floor at the front (z = 0); the kitchen stands against the wall. */
const FLOOR_Y = 126;
const WALL = 30;
const WALL_LINE = VIEW[1] - (FLOOR_Y - WALL * DEPTH_Y);

/** The row of base units: left and right end, top of the worktop. */
const RUN_LEFT = 14;
const RUN_RIGHT = 134;
const WORKTOP = 81;
const WORKTOP_THICK = 2;
/**
 * Handleless fronts: a recessed grip rail (Griffleiste) under the worktop
 * and between the drawers, where the fingers reach behind the front.
 */
const RAIL = 2.5;
const FRONTS_TOP = WORKTOP + WORKTOP_THICK + RAIL;
const PLINTH = 121;
const COLUMN = 30;
const JOINT = 0.6;
const FRONT = 1.2;
/** Three drawers in the second column, each under its own grip rail. */
const DRAWERS = [
  [FRONTS_TOP, 94],
  [94 + RAIL, 108],
  [108 + RAIL, PLINTH],
] as const;

/** The sink in the third column, its rim and basin on the worktop. */
const SINK = { x: [78, 100], z: [6, 21] } as const;
const RIM = 1.6;

/** The tall unit on the right, with a built-in oven. */
const TALL_LEFT = RUN_RIGHT;
const TALL_RIGHT = 166;
const TALL_TOP = 16;
const OVEN = [60.5, 84] as const;

/** Two oak shelves on the wall, lit from below. */
const SHELVES = [30, 52] as const;
const SHELF_LEFT = 20;
const SHELF_RIGHT = 124;
const SHELF_DEPTH = 11;
const SHELF_THICK = 2.4;

/** One front in beech, its grain upright; z from -FRONT to 0. */
function Front({
  x,
  top,
  bottom,
  width = COLUMN - JOINT,
  seed,
}: {
  x: number;
  top: number;
  bottom: number;
  width?: number;
  seed: number;
}) {
  return (
    <Box
      at={[x, top, -FRONT]}
      size={[width, bottom - top, FRONT]}
      fill="fill-holz-hell"
      grain="y"
      hide={["side"]}
      seed={seed}
    />
  );
}

/** A grip rail: the dark recess between the worktop or a front and the front below. */
function Rail({ y, x0, x1 }: { y: number; x0: number; x1: number }) {
  return (
    <g>
      <Flat
        points={[
          [x0, y, 0],
          [x1, y, 0],
          [x1, y + RAIL, 0],
          [x0, y + RAIL, 0],
        ]}
        className="fill-schiefer"
      />
      <Flat
        points={[
          [x0, y, 0],
          [x1, y, 0],
          [x1, y + RAIL, 0],
          [x0, y + RAIL, 0],
        ]}
        className={paint("occlusion")}
      />
    </g>
  );
}

/** The row of base units: plinth, carcass, fronts with grip rails. */
function BaseRow() {
  const columns = [0, 1, 2, 3].map(
    (index) => RUN_LEFT + JOINT / 2 + index * COLUMN,
  );
  return (
    <g>
      <Box
        at={[RUN_LEFT + 1, PLINTH, 4]}
        size={[RUN_RIGHT - RUN_LEFT - 1, FLOOR_Y - PLINTH, WALL - 4]}
        fill="fill-graphit"
        hide={["top", "side"]}
      />
      <Flat
        points={[
          [RUN_LEFT + 1, PLINTH, 4],
          [RUN_RIGHT, PLINTH, 4],
          [RUN_RIGHT, PLINTH + 3, 4],
          [RUN_LEFT + 1, PLINTH + 3, 4],
        ]}
        className={paint("occlusion")}
      />
      <Flat
        points={[
          [RUN_LEFT, WORKTOP, 0],
          [RUN_RIGHT, WORKTOP, 0],
          [RUN_RIGHT, PLINTH, 0],
          [RUN_LEFT, PLINTH, 0],
        ]}
        className="fill-holz-hell"
      />
      <Flat
        points={[
          [RUN_LEFT, WORKTOP, 0],
          [RUN_RIGHT, WORKTOP, 0],
          [RUN_RIGHT, PLINTH, 0],
          [RUN_LEFT, PLINTH, 0],
        ]}
        className="fill-graphit/40"
      />
      <Rail y={WORKTOP + WORKTOP_THICK} x0={RUN_LEFT} x1={RUN_RIGHT} />
      {DRAWERS.slice(1).map(([top]) => (
        <Rail
          key={top}
          y={top - RAIL}
          x0={columns[1] - JOINT / 2}
          x1={columns[1] + COLUMN - JOINT / 2}
        />
      ))}

      <Front x={columns[0]} top={FRONTS_TOP} bottom={PLINTH} seed={50} />
      {DRAWERS.map(([top, bottom], index) => (
        <Front
          key={top}
          x={columns[1]}
          top={top}
          bottom={bottom}
          seed={53 + index * 3}
        />
      ))}
      {[0, 1].map((half) => (
        <Front
          key={half}
          x={columns[2] + half * (COLUMN / 2)}
          top={FRONTS_TOP}
          bottom={PLINTH}
          width={COLUMN / 2 - JOINT}
          seed={64 + half * 3}
        />
      ))}
      <Front x={columns[3]} top={FRONTS_TOP} bottom={PLINTH} seed={70} />
    </g>
  );
}

/**
 * The basin, seen from above through its opening: its back wall and its
 * left wall, each cut to the opening, so nothing shows past the rim. The
 * bottom lies deeper than the front edge lets one see.
 */
function Sink() {
  const [x0, x1] = SINK.x;
  const [z0, z1] = SINK.z;
  const y = WORKTOP;
  const below = (z1 - z0) * DEPTH_Y;
  return (
    <g>
      <Flat
        points={[
          [x0 - RIM, y, z0 - RIM],
          [x1 + RIM, y, z0 - RIM],
          [x1 + RIM, y, z1 + RIM],
          [x0 - RIM, y, z1 + RIM],
        ]}
        className="fill-linie"
      />
      <Flat
        points={[
          [x0 - RIM, y, z0 - RIM],
          [x1 + RIM, y, z0 - RIM],
          [x1 + RIM, y, z1 + RIM],
          [x0 - RIM, y, z1 + RIM],
        ]}
        className={`${paint("top")} stroke-graphit/30`}
      />
      <Flat
        points={[
          [x0, y, z1],
          [x1, y, z1],
          [x1, y, z0],
          [x0, y + below, z1],
        ]}
        className="fill-schiefer"
      />
      <Flat
        points={[
          [x0, y, z1],
          [x1, y, z1],
          [x1, y, z0],
          [x0, y + below, z1],
        ]}
        className={paint("metal")}
      />
      <Flat
        points={[
          [x0, y, z0],
          [x0, y, z1],
          [x0, y + below, z1],
        ]}
        className="fill-schiefer"
      />
      <Flat
        points={[
          [x0, y, z0],
          [x0, y, z1],
          [x0, y + below, z1],
        ]}
        className={paint("side")}
      />
      <Flat
        points={[
          [x0, y, z1],
          [x1, y, z1],
          [x1, y + 2, z1],
          [x0, y + 2, z1],
        ]}
        className={paint("occlusion")}
      />
      <Line
        points={[
          [x0, y, z0],
          [x0, y, z1],
          [x1, y, z1],
        ]}
        className="stroke-graphit/50"
      />
      <Line
        points={[
          [x0, y, z0],
          [x1, y, z0],
          [x1, y, z1],
        ]}
        className="stroke-weiss/70"
      />
    </g>
  );
}

/** A tap of steel behind the sink: post, spout to the front, nozzle, lever. */
function Tap() {
  const x = (SINK.x[0] + SINK.x[1]) / 2 - 0.6;
  return (
    <g>
      <FloorShadow y={WORKTOP} x={[x - 2, x + 4]} z={[24, 28]} />
      <Box
        at={[x, 69, 25.4]}
        size={[1.2, WORKTOP - 69, 1.2]}
        fill="fill-schiefer"
        metal
      />
      <Box
        at={[x + 1.2, 73, 25.6]}
        size={[2.8, 0.7, 0.8]}
        fill="fill-schiefer"
        metal
      />
      <Box
        at={[x, 69, 15]}
        size={[1.2, 1.2, 10.4]}
        fill="fill-schiefer"
        metal
      />
      <Box
        at={[x + 0.1, 70.2, 15.1]}
        size={[1, 2, 1]}
        fill="fill-graphit"
        metal
      />
    </g>
  );
}

/** A beech cutting board with a knife, and a crock with wooden spoons. */
function OnTheWorktop() {
  return (
    <g>
      <FloorShadow y={WORKTOP} x={[19, 30]} z={[18, 28]} />
      {[
        [23.2, 66, 22.8, -1],
        [25.4, 64.5, 23.6, 1],
      ].map(([sx, sy, sz, tilt]) => (
        <g key={sx}>
          <Box
            at={[sx + tilt, sy, sz]}
            size={[0.8, 8, 0.8]}
            fill="fill-holz-hell"
            grain="y"
          />
          <Box
            at={[sx - 0.6 + tilt * 1.5, sy - 3, sz - 0.2]}
            size={[2, 3, 1.2]}
            fill="fill-holz-hell"
            grain="y"
            seed={sx}
          />
        </g>
      ))}
      <Box at={[21, 72, 21]} size={[7, WORKTOP - 72, 6]} fill="fill-schiefer" />
      <Box
        at={[20.8, 72, 20.8]}
        size={[7.4, 0.8, 6.4]}
        fill="fill-graphit"
        hide={["top"]}
      />
      <Flat
        points={[
          [21.3, 72.4, 27],
          [27.7, 72.4, 27],
          [27.7, 72.4, 21],
          [21.3, 72.4, 21],
        ]}
        className="fill-graphit/70"
      />

      <FloorShadow y={WORKTOP} x={[34, 62]} z={[4, 20]} />
      <Box
        at={[36, WORKTOP - 1.4, 6]}
        size={[24, 1.4, 13]}
        fill="fill-holz-hell"
        grain="x"
        knots={1}
        seed={80}
      />
      <Flat
        points={[
          [55, WORKTOP - 1.4, 10.5],
          [57, WORKTOP - 1.4, 10.5],
          [57, WORKTOP - 1.4, 14],
          [55, WORKTOP - 1.4, 14],
        ]}
        className="fill-holz-dunkel/40"
      />
      <Flat
        points={[
          [40, WORKTOP - 1.6, 12],
          [52, WORKTOP - 1.6, 12],
          [50.5, WORKTOP - 1.6, 14.4],
          [40, WORKTOP - 1.6, 14],
        ]}
        className="fill-linie"
      />
      <Flat
        points={[
          [40, WORKTOP - 1.6, 12],
          [52, WORKTOP - 1.6, 12],
          [50.5, WORKTOP - 1.6, 14.4],
          [40, WORKTOP - 1.6, 14],
        ]}
        className={`${paint("metal")} stroke-graphit/30`}
      />
      <Box
        at={[34.5, WORKTOP - 2.6, 12]}
        size={[5.5, 1.2, 2]}
        fill="fill-holz-dunkel"
        grain="x"
        seed={82}
      />
      <Screw at={[36, WORKTOP - 2, 12]} r={0.3} slot={false} />
      <Screw at={[38.6, WORKTOP - 2, 12]} r={0.3} slot={false} />
    </g>
  );
}

/** The worktop in oak, the upstand along the wall, sink, tap and things on it. */
function Worktop() {
  return (
    <g>
      <Box
        at={[RUN_LEFT - 1, WORKTOP, -1.5]}
        size={[RUN_RIGHT - RUN_LEFT + 1, WORKTOP_THICK, WALL + 1.5]}
        fill="fill-holz"
        grain="x"
        hide={["side"]}
        seed={6}
      />
      <Box
        at={[RUN_LEFT - 1, WORKTOP - 4, WALL - 1]}
        size={[RUN_RIGHT - RUN_LEFT + 1, 4, 1]}
        fill="fill-holz"
        grain="x"
        hide={["side"]}
        seed={8}
      />
      <Sink />
      <Tap />
      <OnTheWorktop />
    </g>
  );
}

/** A lid on a jar, a jar with its contents showing through the glass. */
function Jar({
  x,
  shelf,
  height,
  contents,
}: {
  x: number;
  shelf: number;
  height: number;
  contents: string;
}) {
  const z = WALL - 8;
  const top = shelf - height;
  return (
    <g>
      <Box at={[x, top, z]} size={[5, height, 5]} fill="fill-weiss" />
      <Flat
        points={[
          [x + 0.4, top + height * 0.35, z],
          [x + 4.6, top + height * 0.35, z],
          [x + 4.6, shelf - 0.4, z],
          [x + 0.4, shelf - 0.4, z],
        ]}
        className={contents}
      />
      <Box
        at={[x - 0.2, top - 1, z - 0.2]}
        size={[5.4, 1, 5.4]}
        fill="fill-holz-dunkel"
        grain="x"
        seed={x}
      />
    </g>
  );
}

/** A leaf of a plant, from its stem at the base out to its tip. */
function Leaf({
  base,
  tip,
  width,
  className,
}: {
  base: Point;
  tip: Point;
  width: number;
  className: string;
}) {
  const [bx, by] = project(base);
  const [tx, ty] = project(tip);
  const mx = (bx + tx) / 2;
  const my = (by + ty) / 2;
  const length = Math.hypot(tx - bx, ty - by);
  const nx = (-(ty - by) / length) * width;
  const ny = ((tx - bx) / length) * width;
  const at = (value: number) => Math.round(value * 100) / 100;
  return (
    <path
      d={`M${at(bx)} ${at(by)}Q${at(mx + nx)} ${at(my + ny)} ${at(tx)} ${at(ty)}Q${at(mx - nx)} ${at(my - ny)} ${at(bx)} ${at(by)}Z`}
      className={`${className} stroke-graphit/30`}
    />
  );
}

/** What stands on the shelves: jars, plates, a plant, cups and cookbooks. */
function OnTheShelves() {
  const [upper, lower] = SHELVES;
  const z = WALL - 9;
  return (
    <g>
      <Jar x={26} shelf={lower} height={7} contents="fill-holz-hell" />
      <Jar x={32.5} shelf={lower} height={9} contents="fill-holz-dunkel/70" />
      <Jar x={39} shelf={lower} height={6} contents="fill-tannengruen/60" />

      {[0, 1, 2, 3, 4].map((plate) => (
        <Box
          key={plate}
          at={[54 + (plate % 2) * 0.3, lower - 1 - plate, z]}
          size={[14, 1, 9]}
          fill="fill-weiss"
        />
      ))}
      {[0, 1].map((bowl) => (
        <Box
          key={bowl}
          at={[73 + bowl * 0.6, lower - 3 - bowl * 3, z + 1 + bowl * 0.6]}
          size={[9 - bowl * 1.2, 3, 7 - bowl * 1.2]}
          fill={bowl ? "fill-tannengruen" : "fill-linie"}
        />
      ))}

      <Leaf
        base={[107, lower - 6, WALL - 5]}
        tip={[99, lower - 14, WALL - 5]}
        width={2.2}
        className="fill-tannengruen"
      />
      <Leaf
        base={[107, lower - 6, WALL - 5]}
        tip={[106, lower - 18, WALL - 5]}
        width={2.4}
        className="fill-tannengruen-dunkel"
      />
      <Leaf
        base={[107, lower - 6, WALL - 5]}
        tip={[115, lower - 15, WALL - 5]}
        width={2.2}
        className="fill-tannengruen"
      />
      <Leaf
        base={[107, lower - 6, WALL - 6]}
        tip={[112, lower - 9, WALL - 8]}
        width={1.6}
        className="fill-tannengruen-dunkel"
      />
      <Box
        at={[104, lower - 6, WALL - 8]}
        size={[6.5, 6, 6]}
        fill="fill-werkstatt"
      />
      <Box
        at={[103.6, lower - 6.6, WALL - 8.2]}
        size={[7.3, 1.4, 6.4]}
        fill="fill-werkstatt"
        hide={["top"]}
      />

      {[26, 31, 36].map((cup, index) => (
        <g key={cup}>
          <Box
            at={[cup + 3.2, upper - 3.4, WALL - 6]}
            size={[1, 2, 0.8]}
            fill={index === 1 ? "fill-tannengruen" : "fill-weiss"}
          />
          <Box
            at={[cup, upper - 4, WALL - 7]}
            size={[3.4, 4, 3.4]}
            fill={index === 1 ? "fill-tannengruen" : "fill-weiss"}
          />
        </g>
      ))}

      {[
        [88, 2.6, 12, "fill-tannengruen"],
        [90.6, 3, 13, "fill-schiefer"],
        [93.6, 2.2, 11, "fill-holz-dunkel"],
        [95.8, 3, 12.5, "fill-werkstatt"],
        [98.8, 2.4, 11.5, "fill-weiss"],
      ].map(([bx, width, height, fill]) => (
        <g key={bx}>
          <Box
            at={[Number(bx), upper - Number(height), WALL - 9]}
            size={[Number(width), Number(height), 8]}
            fill={String(fill)}
          />
          <Line
            points={[
              [Number(bx) + 0.3, upper - Number(height) + 2, WALL - 9],
              [
                Number(bx) + Number(width) - 0.3,
                upper - Number(height) + 2,
                WALL - 9,
              ],
            ]}
            className="stroke-weiss/60"
          />
        </g>
      ))}
      <Flat
        points={[
          [104.6, upper, WALL - 9],
          [107.2, upper, WALL - 9],
          [104, upper - 11, WALL - 9],
          [101.4, upper - 11, WALL - 9],
        ]}
        className="fill-tannengruen-dunkel"
      />
      <Flat
        points={[
          [104.6, upper, WALL - 9],
          [107.2, upper, WALL - 9],
          [104, upper - 11, WALL - 9],
          [101.4, upper - 11, WALL - 9],
        ]}
        className={`${paint("front")} stroke-graphit/30`}
      />
    </g>
  );
}

/** The two shelves: the light of the lamp under each on the wall below. */
function Shelves() {
  return (
    <g>
      {SHELVES.map((top) => (
        <Flat
          key={`glow-${top}`}
          points={[
            [SHELF_LEFT - 6, top + SHELF_THICK, WALL],
            [SHELF_RIGHT + 6, top + SHELF_THICK, WALL],
            [SHELF_RIGHT + 6, top + SHELF_THICK + 18, WALL],
            [SHELF_LEFT - 6, top + SHELF_THICK + 18, WALL],
          ]}
          className={paint("glow")}
        />
      ))}
      {SHELVES.map((top, index) => (
        <g key={top}>
          <Flat
            points={[
              [SHELF_LEFT + 1, top + SHELF_THICK, WALL],
              [SHELF_RIGHT + 3, top + SHELF_THICK, WALL],
              [SHELF_RIGHT + 3, top + SHELF_THICK + 1.2, WALL],
              [SHELF_LEFT + 1, top + SHELF_THICK + 1.2, WALL],
            ]}
            className="fill-graphit/10"
          />
          <Box
            at={[SHELF_LEFT, top, WALL - SHELF_DEPTH]}
            size={[SHELF_RIGHT - SHELF_LEFT, SHELF_THICK, SHELF_DEPTH]}
            fill="fill-holz"
            grain="x"
            knots={index}
            seed={20 + index * 4}
          />
          <Line
            points={[
              [SHELF_LEFT + 1, top + SHELF_THICK, WALL - SHELF_DEPTH + 1],
              [SHELF_RIGHT - 1, top + SHELF_THICK, WALL - SHELF_DEPTH + 1],
            ]}
            className="stroke-weiss"
          />
        </g>
      ))}
    </g>
  );
}

/** The tall unit: carcass, a door above, the oven, a deep drawer below. */
function TallUnit() {
  const x = TALL_LEFT + JOINT / 2;
  const width = TALL_RIGHT - TALL_LEFT - JOINT;
  const [ovenTop, ovenBottom] = OVEN;
  return (
    <g>
      <Box
        at={[TALL_LEFT + 1, PLINTH, 4]}
        size={[TALL_RIGHT - TALL_LEFT - 2, FLOOR_Y - PLINTH, WALL - 5]}
        fill="fill-graphit"
        hide={["top"]}
      />
      <Box
        at={[TALL_LEFT, TALL_TOP, 0]}
        size={[TALL_RIGHT - TALL_LEFT, PLINTH - TALL_TOP, WALL]}
        fill="fill-holz-hell"
        grain="y"
        seed={90}
      />
      <Flat
        points={[
          [TALL_LEFT, TALL_TOP, 0],
          [TALL_RIGHT, TALL_TOP, 0],
          [TALL_RIGHT, PLINTH, 0],
          [TALL_LEFT, PLINTH, 0],
        ]}
        className="fill-graphit/40"
      />
      <Front
        x={x}
        top={TALL_TOP + JOINT}
        bottom={ovenTop - RAIL}
        width={width}
        seed={92}
      />
      <Rail y={ovenTop - RAIL} x0={TALL_LEFT} x1={TALL_RIGHT} />
      <Rail y={ovenBottom} x0={TALL_LEFT} x1={TALL_RIGHT} />
      <Front
        x={x}
        top={ovenBottom + RAIL}
        bottom={PLINTH}
        width={width}
        seed={95}
      />

      <Box
        at={[x, ovenTop, -0.8]}
        size={[width, 4, 0.8]}
        fill="fill-linie"
        metal
        hide={["side"]}
      />
      {[0, 1, 2].map((knob) => (
        <Screw
          key={knob}
          at={[x + 5 + knob * 4, ovenTop + 2, -1]}
          r={0.9}
          slot={false}
          className="fill-schiefer"
        />
      ))}
      <Flat
        points={[
          [x + 19, ovenTop + 1.2, -0.8],
          [x + width - 3, ovenTop + 1.2, -0.8],
          [x + width - 3, ovenTop + 2.8, -0.8],
          [x + 19, ovenTop + 2.8, -0.8],
        ]}
        className="fill-graphit/80"
      />
      <Box
        at={[x, ovenTop + 4, -1]}
        size={[width, ovenBottom - ovenTop - 4, 1]}
        fill="fill-graphit"
        hide={["side"]}
      />
      <Flat
        points={[
          [x + 3, ovenTop + 9, -1],
          [x + width - 3, ovenTop + 9, -1],
          [x + width - 3, ovenBottom - 3, -1],
          [x + 3, ovenBottom - 3, -1],
        ]}
        className="fill-schiefer/40"
      />
      <Flat
        points={[
          [x, ovenTop + 4, -1],
          [x + width, ovenTop + 4, -1],
          [x + width, ovenBottom, -1],
          [x, ovenBottom, -1],
        ]}
        className={paint("metal")}
      />
      <Flat
        points={[
          [x + 4, ovenTop + 7.6, -1],
          [x + width - 2, ovenTop + 7.6, -1],
          [x + width - 2, ovenTop + 9, -1],
          [x + 4, ovenTop + 9, -1],
        ]}
        className="fill-graphit/30"
      />
      {[x + 3, x + width - 4].map((post) => (
        <Box
          key={post}
          at={[post, ovenTop + 6, -2.6]}
          size={[1, 1, 1.6]}
          fill="fill-schiefer"
          metal
        />
      ))}
      <Box
        at={[x + 2, ovenTop + 5.6, -3.8]}
        size={[width - 4, 1.2, 1.2]}
        fill="fill-linie"
        metal
      />
    </g>
  );
}

/**
 * Küchen, in relief: a row of base units against the wall, the fronts in
 * beech without handles (grip rails under the worktop and between the
 * drawers), an oak worktop with an upstand, a steel sink and tap, a
 * cutting board with a knife, a crock with spoons. Above, two oak shelves
 * with a lamp under each that lights the wall below, with jars, plates,
 * bowls, cups, cookbooks and a plant. On the right a tall unit with an
 * oven. A tiled floor.
 */
export function KuecheRelief() {
  return (
    <>
      <ReliefFloor surface="bg-linie floor-tiles" />
      <ReliefStage
        size={VIEW}
        maxWidth={92}
        maxHeight={76}
        wallLine={WALL_LINE}
      >
        <Flat
          points={[
            [TALL_RIGHT, TALL_TOP - 1, WALL],
            [TALL_RIGHT + 14, TALL_TOP + 8, WALL],
            [TALL_RIGHT + 14, FLOOR_Y, WALL],
            [TALL_RIGHT, FLOOR_Y, WALL],
          ]}
          className={paint("cast")}
        />
        <Shelves />
        <OnTheShelves />
        <FloorShadow
          y={FLOOR_Y}
          x={[RUN_LEFT - 6, TALL_RIGHT + 10]}
          z={[-8, WALL + 4]}
        />
        <FloorShadow y={FLOOR_Y} x={[RUN_LEFT, TALL_RIGHT + 2]} z={[1, 7]} />
        <BaseRow />
        <Worktop />
        <TallUnit />
      </ReliefStage>
      <ReliefVignette />
    </>
  );
}
