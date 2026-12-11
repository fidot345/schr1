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
} from "./solid";

/** The drawing, 160 x 112 units: 2.5 cm a unit. */
const VIEW = [160, 112] as const;
/** The floor; the wall stands at z = 0. */
const FLOOR_Y = 106;
const WALL_LINE = VIEW[1] - FLOOR_Y;

/**
 * The wall reaches past the drawing on every side, so a frame of any
 * proportions shows wall and ceiling to its edges, and a tilt no edge.
 */
const WALL_LEFT = -44;
const WALL_RIGHT = 204;
const ABOVE = -80;

/** Where the ceiling meets the wall, the cornice under it, the skirting. */
const CEILING = 8;
const CORNICE = 4;
const SKIRTING = 5;
/** Upright boards of spruce (Profilholz), tongue and groove. */
const BOARD = 4.8;
const BOARDS = Array.from(
  { length: Math.ceil((WALL_RIGHT - WALL_LEFT) / BOARD) },
  (_, index) => WALL_LEFT + index * BOARD,
);
/** Beams of the ceiling, their heads coming out of the wall towards us. */
const BEAMS = Array.from({ length: 9 }, (_, index) => -36 + index * 28);
const BEAM = [7, 7, 12] as const;

/** The doorway: the opening, its casing, the reveal through the wall. */
const OPENING = [96, 26, 132, FLOOR_Y] as const;
const CASING = 3.5;
const CASING_Z = -2;
const REVEAL = 8;
/** How deep the back wall of the next room stands. */
const BEYOND = 60;

/** A bench built in along the wall, left of the doorway. */
const BENCH = { left: 14, right: 80, seat: FLOOR_Y - 18, depth: 17 } as const;

/**
 * The ceiling above the wall, in Linie so it reads on a light page, a
 * little lighter along the wall, where the daylight reaches it.
 */
function Ceiling() {
  return (
    <g>
      <Flat
        points={[
          [WALL_LEFT, ABOVE, 0],
          [WALL_RIGHT, ABOVE, 0],
          [WALL_RIGHT, CEILING, 0],
          [WALL_LEFT, CEILING, 0],
        ]}
        className="fill-linie"
      />
      <Flat
        points={[
          [WALL_LEFT, CEILING - 12, 0],
          [WALL_RIGHT, CEILING - 12, 0],
          [WALL_RIGHT, CEILING, 0],
          [WALL_LEFT, CEILING, 0],
        ]}
        className="fill-weiss/50"
      />
      <Line
        points={[
          [WALL_LEFT, CEILING, 0],
          [WALL_RIGHT, CEILING, 0],
        ]}
        className="stroke-feldrand"
      />
    </g>
  );
}

/**
 * The panelling: upright spruce boards with knots, every board a little
 * different in tone, a light edge along each joint where the tongue
 * catches the light.
 */
function Panelling() {
  const top = CEILING + CORNICE;
  const bottom = FLOOR_Y - SKIRTING;
  return (
    <g>
      {BOARDS.map((x, index) => (
        <g key={x}>
          <Face
            corners={[
              [x, top, 0],
              [x + BOARD, top, 0],
              [x + BOARD, bottom, 0],
              [x, bottom, 0],
            ]}
            fill="fill-holz-hell"
            species="spruce"
            grain="ad"
            knots={index % 3 === 1 ? 1 : 0}
            seed={100 + index * 7}
          />
          {index % 4 === 2 && (
            <Flat
              points={[
                [x, top, 0],
                [x + BOARD, top, 0],
                [x + BOARD, bottom, 0],
                [x, bottom, 0],
              ]}
              className="fill-holz/25"
            />
          )}
          <Line
            points={[
              [x + 0.5, top, 0],
              [x + 0.5, bottom, 0],
            ]}
            className="stroke-weiss/45"
          />
        </g>
      ))}
    </g>
  );
}

/** The cornice under the ceiling, in two steps, and its shade on the boards. */
function Cornice() {
  return (
    <g>
      <Flat
        points={[
          [WALL_LEFT, CEILING + CORNICE, 0],
          [WALL_RIGHT, CEILING + CORNICE, 0],
          [WALL_RIGHT, CEILING + CORNICE + 5, 0],
          [WALL_LEFT, CEILING + CORNICE + 5, 0],
        ]}
        className={paint("occlusion")}
      />
      <Box
        at={[WALL_LEFT, CEILING + 2.6, -1.4]}
        size={[WALL_RIGHT - WALL_LEFT, CORNICE - 2.6, 1.4]}
        fill="fill-holz"
        grain="x"
        hide={["side"]}
        seed={5}
      />
      <Box
        at={[WALL_LEFT, CEILING, -2.6]}
        size={[WALL_RIGHT - WALL_LEFT, 2.6, 2.6]}
        fill="fill-holz"
        grain="x"
        hide={["top", "side"]}
        seed={7}
      />
    </g>
  );
}

/**
 * The heads of the ceiling beams in oak, end grain with its rings to the
 * front, and the shadow each casts on the wall, down to the right.
 */
function Beams() {
  const [w, h, d] = BEAM;
  return (
    <g>
      {BEAMS.map((x) => (
        <Flat
          key={`shadow-${x}`}
          points={[
            [x + 1, CEILING + h, 0],
            [x + w, CEILING, 0],
            [x + w + 5, CEILING + 3, 0],
            [x + w + 5, CEILING + h + 4, 0],
            [x + 4, CEILING + h + 4, 0],
          ]}
          className="fill-graphit/10"
        />
      ))}
      {BEAMS.map((x, index) => (
        <Box
          key={x}
          at={[x, CEILING, -d]}
          size={[w, h, d]}
          fill="fill-holz"
          grain="z"
          hide={["top"]}
          seed={60 + index * 3}
        />
      ))}
    </g>
  );
}

/** The skirting in walnut, on both sides of the doorway. */
function Skirting() {
  const [left, , right] = OPENING;
  return (
    <g>
      {[
        [WALL_LEFT, left - CASING],
        [right + CASING, WALL_RIGHT],
      ].map(([x0, x1], index) => (
        <Box
          key={x0}
          at={[x0, FLOOR_Y - SKIRTING, -1.2]}
          size={[x1 - x0, SKIRTING, 1.2]}
          fill="fill-holz-dunkel"
          grain="x"
          hide={index === 1 ? ["side"] : []}
          seed={9 + index}
        />
      ))}
    </g>
  );
}

/**
 * The doorway: the next room seen through it, its back wall with a
 * window and a patch of sun on its floor; the reveal lined with oak,
 * an oak threshold, the walnut casing mitred at the top, and the sun
 * that falls through onto the floor of this room.
 */
function Doorway() {
  const [l, t, r, b] = OPENING;
  const z = CASING_Z;
  const deep = REVEAL - z;
  // The opening as it is drawn at the front of the casing.
  const xr = r + z * DEPTH_X;
  const yt = t - z * DEPTH_Y;
  // Where the reveal ends and the floor of the next room meets its wall.
  const xBack = l + REVEAL * DEPTH_X;
  const yBack = b - REVEAL * DEPTH_Y;
  const yWall = b - BEYOND * DEPTH_Y;
  const screen = (points: readonly (readonly [number, number])[]): Point[] =>
    points.map(([x, y]) => [x, y, 0]);
  const casing: readonly {
    corners: readonly [Point, Point, Point, Point];
    grain: "ab" | "ad";
  }[] = [
    {
      corners: [
        [l - CASING, t - CASING, z],
        [l, t, z],
        [l, b, z],
        [l - CASING, b, z],
      ],
      grain: "ad",
    },
    {
      corners: [
        [r + CASING, t - CASING, z],
        [r + CASING, b, z],
        [r, b, z],
        [r, t, z],
      ],
      grain: "ab",
    },
    {
      corners: [
        [l - CASING, t - CASING, z],
        [r + CASING, t - CASING, z],
        [r, t, z],
        [l, t, z],
      ],
      grain: "ab",
    },
  ];

  return (
    <g>
      <Flat
        points={screen([
          [xBack, yt],
          [xr, yt],
          [xr, yWall],
          [xBack, yWall],
        ])}
        className="fill-moos"
      />
      <Flat
        points={screen([
          [xBack + 9, 36],
          [xBack + 25, 36],
          [xBack + 25, 66],
          [xBack + 9, 66],
        ])}
        className="fill-holz-hell"
      />
      <Flat
        points={screen([
          [xBack + 10.5, 37.5],
          [xBack + 23.5, 37.5],
          [xBack + 23.5, 64.5],
          [xBack + 10.5, 64.5],
        ])}
        className="fill-weiss"
      />
      <Line
        points={screen([
          [xBack + 17, 37.5],
          [xBack + 17, 64.5],
        ])}
        className="stroke-holz-hell"
      />
      <Line
        points={screen([
          [xBack + 10.5, 47],
          [xBack + 23.5, 47],
        ])}
        className="stroke-holz-hell"
      />
      <Flat
        points={screen([
          [xBack, yWall],
          [xr, yWall],
          [xr, yBack],
          [xBack, yBack],
        ])}
        className="fill-holz"
      />
      <Flat
        points={screen([
          [xBack, yWall],
          [xr, yWall],
          [xr, yBack],
          [xBack, yBack],
        ])}
        className="fill-graphit/15"
      />
      <Flat
        points={screen([
          [xBack + 6, yWall + 1],
          [xBack + 18, yWall + 1],
          [xBack + 13, yBack - 1],
          [xBack, yBack - 1],
        ])}
        className="fill-weiss/45"
      />
      <Line
        points={screen([
          [xBack, yWall],
          [xr, yWall],
        ])}
        className="stroke-graphit/30"
      />
      <Flat
        points={screen([
          [l, yt],
          [xr, yt],
          [xr, yt + 10],
          [l, yt + 10],
        ])}
        className={paint("occlusion")}
      />

      <Face
        corners={[
          [l, t, z],
          [l, t + deep * DEPTH_Y, REVEAL],
          [l, b, REVEAL],
          [l, b, z],
        ]}
        fill="fill-holz"
        facing="side"
        grain="ad"
        seed={40}
      />
      <Face
        corners={[
          [l, b, z],
          [l, b, REVEAL],
          [r - deep * DEPTH_X, b, REVEAL],
          [r, b, z],
        ]}
        fill="fill-holz"
        facing="top"
        grain="ab"
        seed={42}
      />

      <Flat
        points={[
          [r + 0.5, b, z],
          [l + 2, b, z],
          [l - 10, b, -20],
          [r - 14, b, -20],
        ]}
        className="fill-weiss/25"
      />

      <Flat
        points={[
          [r + CASING, t - CASING + 1, 0],
          [r + CASING + 2.5, t - CASING + 3, 0],
          [r + CASING + 2.5, b - SKIRTING, 0],
          [r + CASING, b - SKIRTING, 0],
        ]}
        className={paint("cast")}
      />
      {casing.map(({ corners, grain }, index) => (
        <g key={corners[0].join("-")}>
          <Face
            corners={corners}
            fill="fill-holz-dunkel"
            grain={grain}
            seed={46 + index * 3}
          />
        </g>
      ))}
      <Line
        points={[
          [l - CASING + 1, t - CASING + 1, z],
          [r + CASING - 1, t - CASING + 1, z],
        ]}
        className="stroke-weiss/45"
      />
      <Line
        points={[
          [l - CASING + 1, t - CASING + 1, z],
          [l - CASING + 1, b, z],
        ]}
        className="stroke-weiss/45"
      />
      <Face
        corners={[
          [l - CASING, t - CASING, z],
          [r + CASING, t - CASING, z],
          [r + CASING, t - CASING, 0],
          [l - CASING, t - CASING, 0],
        ]}
        fill="fill-holz-dunkel"
        facing="top"
      />
      <Face
        corners={[
          [r + CASING, t - CASING, z],
          [r + CASING, t - CASING, 0],
          [r + CASING, b, 0],
          [r + CASING, b, z],
        ]}
        fill="fill-holz-dunkel"
        facing="side"
      />
    </g>
  );
}

/**
 * A bench built in along the wall: an oak seat on two side boards, an
 * apron under the seat, a cushion of green cloth, its shadows.
 */
function Bench() {
  const { left, right, seat, depth } = BENCH;
  return (
    <g>
      <Flat
        points={[
          [right, seat, 0],
          [right + 5, seat + 3, 0],
          [right + 5, FLOOR_Y - SKIRTING, 0],
          [right, FLOOR_Y - SKIRTING, 0],
        ]}
        className={paint("cast")}
      />
      <FloorShadow y={FLOOR_Y} x={[left - 4, right + 8]} z={[-depth - 5, 0]} />
      {[left + 1, right - 3.4].map((x, index) => (
        <Box
          key={x}
          at={[x, seat + 2, -depth + 2]}
          size={[2.4, FLOOR_Y - seat - 2, depth - 2]}
          fill="fill-holz"
          grain="y"
          seed={20 + index * 3}
        />
      ))}
      <Box
        at={[left + 1, seat + 2, -depth + 2.4]}
        size={[right - left - 2, 6, 1.6]}
        fill="fill-holz"
        grain="x"
        hide={["side"]}
        knots={1}
        seed={26}
      />
      <Flat
        points={[
          [left + 1, seat + 8, -depth + 2.4],
          [right - 1, seat + 8, -depth + 2.4],
          [right - 1, seat + 11, -depth + 2.4],
          [left + 1, seat + 11, -depth + 2.4],
        ]}
        className="fill-graphit/10"
      />
      <Box
        at={[left, seat, -depth]}
        size={[right - left, 2, depth]}
        fill="fill-holz"
        grain="x"
        seed={28}
      />
      <Box
        at={[left + 6, seat - 2.6, -depth + 2.5]}
        size={[30, 2.6, depth - 4]}
        fill="fill-tannengruen"
      />
      <Line
        points={[
          [left + 6.6, seat - 1.3, -depth + 2.5],
          [left + 35.4, seat - 1.3, -depth + 2.5],
        ]}
        className="stroke-moos/50"
      />
    </g>
  );
}

/**
 * Innenausbau, in relief: a room clad in upright spruce boards with
 * knots, a two-step cornice under a light ceiling, the oak heads of the
 * ceiling beams with their rings, a walnut skirting. A doorway with a
 * walnut casing and an oak reveal and threshold opens into the next room,
 * where the sun comes through a window; it falls through the doorway onto
 * the floor. Along the wall a built-in bench with a green cushion.
 */
export function AusbauRelief() {
  return (
    <>
      <ReliefFloor surface="bg-holz floor-boards" />
      <ReliefStage
        size={VIEW}
        maxWidth={130}
        maxHeight={86}
        wallLine={WALL_LINE}
        center={48}
      >
        <Ceiling />
        <Panelling />
        <Cornice />
        <Beams />
        <Skirting />
        <Doorway />
        <Bench />
      </ReliefStage>
      <ReliefVignette />
    </>
  );
}
