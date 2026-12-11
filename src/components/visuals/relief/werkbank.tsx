import { Daylight } from "../parts";
import {
  Box,
  DEPTH_Y,
  Flat,
  type Point,
  project,
  ReliefFloor,
  ReliefStage,
} from "./solid";

/** The drawing, 160 x 100 units: about a 1.6 m bench at 1 cm a unit. */
const VIEW = [160, 100] as const;
/** The floor at the front (z = 0) and how deep the wall stands behind it. */
const FLOOR_Y = 94;
const WALL_Z = 48;
const WALL_LINE = VIEW[1] - (FLOOR_Y - WALL_Z * DEPTH_Y);

/** The bench top: front left corner, length, thickness and depth. */
const TOP: Point = [18, 42, 0];
const LEGS: readonly Point[] = [
  [22, 50, 32],
  [125, 50, 32],
];
const FRONT_LEGS: readonly Point[] = [
  [22, 50, 1],
  [125, 50, 1],
];
const DOG_HOLES = Array.from({ length: 9 }, (_, index) => 50 + index * 10);

/** The saw rests with its tip in the cut on top of the clamped board. */
const SAW_TIP: Point = [25, 30, -1.5];
const BLADE = 58;
const TOOTH = 2.4;
const TEETH = Array.from(
  { length: Math.floor(BLADE / TOOTH) },
  (_, index) =>
    `${index * TOOTH},0 ${index * TOOTH + TOOTH / 2},1.2 ${(index + 1) * TOOTH},0`,
).join(" ");
const HANDLE =
  "M55 -15 H69 Q74 -15 74 -10 V-1 Q74 4 69 4 H59 Q55 4 55 0 Z M60 -10 V-2 H69 V-10 Z";

/** Sawdust falling from the cut, x and y in the plane in front of the vise. */
const DUST = [
  [41.6, 30],
  [42.8, 35.5],
  [41.9, 41],
  [43.4, 63],
  [42.2, 70],
  [43.6, 77],
  [42.6, 84],
] as const;

/** A carpenter's handsaw, with a handle of some thickness. */
function Saw() {
  const [x, y] = project(SAW_TIP);
  const [dx, dy] = project([0, 0, 2.5]);
  return (
    <g transform={`translate(${x} ${y}) rotate(-12)`}>
      <polygon
        points={`0,0 ${BLADE},0 ${BLADE},-12 0,-4.5`}
        className="fill-schiefer"
      />
      <polygon points={TEETH} className="fill-schiefer" />
      <line
        x1={0}
        y1={-4.3}
        x2={BLADE}
        y2={-11.8}
        className="stroke-weiss/50"
        strokeWidth={0.6}
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={HANDLE}
        transform={`translate(${dx} ${dy})`}
        fillRule="evenodd"
        className="fill-holz-dunkel"
      />
      <path d={HANDLE} fillRule="evenodd" className="fill-holz" />
      <path
        d={HANDLE}
        fillRule="evenodd"
        className="fill-none stroke-graphit/30"
        strokeWidth={0.6}
        vectorEffect="non-scaling-stroke"
      />
      <circle cx={57.5} cy={-11.5} r={0.9} className="fill-holz-hell" />
      <circle cx={57.5} cy={1} r={0.9} className="fill-holz-hell" />
    </g>
  );
}

/** Curls of shavings next to the plane, drawn in the plane of the picture. */
function Shavings() {
  return (
    <g className="fill-none stroke-holz-hell" strokeWidth={0.8}>
      {(
        [
          [112, 41.2, 14],
          [116.5, 41.4, 21],
          [110.5, 41.6, 26],
        ] as const
      ).map((point) => {
        const [x, y] = project(point);
        return (
          <path
            key={point.join("-")}
            d={`M${x} ${y} a2.4 1.6 0 1 1 3 -0.6 a1.6 1.1 0 1 1 -1.8 0.4`}
          />
        );
      })}
    </g>
  );
}

/**
 * Hero, in relief: a joiner's bench in a workshop. A board stands in the
 * front vise with a tenon half cut, the handsaw rests in the cut, sawdust
 * falls to the floor. On the top a plane with shavings, a square and a
 * pencil; on the shelf below offcuts and a tool box; on the wall a rail
 * with chisels, a square and a mallet. Work in progress without a person
 * (docs/css-visuals-analysis.md, 2.4). Small frames leave out the small
 * tools and the dust.
 */
export function WerkbankRelief() {
  const [, y, z] = TOP;
  return (
    <>
      <ReliefFloor surface="bg-linie floor-joints" />
      <ReliefStage
        size={VIEW}
        maxWidth={92}
        maxHeight={70}
        wallLine={WALL_LINE}
      >
        <g className="@max-xs:hidden">
          <Flat
            points={[
              [128, 46, WALL_Z],
              [138, 52, WALL_Z],
              [138, FLOOR_Y, WALL_Z],
              [128, FLOOR_Y, WALL_Z],
            ]}
            className="fill-graphit/10"
          />
          <Box
            at={[84, 8, 45]}
            size={[44, 3, 2]}
            fill="fill-holz-dunkel"
            grain="x"
            seed={3}
          />
          {[88, 94, 100].map((chisel, index) => (
            <g key={chisel}>
              <Box
                at={[chisel, 11, 45.5]}
                size={[2.6, 8, 1.4]}
                fill="fill-holz"
                grain="y"
                seed={20 + index}
              />
              <Flat
                points={[
                  [chisel + 0.4 - index * 0.1, 19, 45.5],
                  [chisel + 2.2 + index * 0.1, 19, 45.5],
                  [chisel + 2 + index * 0.1, 26, 45.5],
                  [chisel + 0.6 - index * 0.1, 26, 45.5],
                ]}
                className="fill-schiefer"
              />
            </g>
          ))}
          <Box
            at={[108, 11, 45.5]}
            size={[2.2, 12, 1.4]}
            fill="fill-holz-dunkel"
            grain="y"
            seed={30}
          />
          <Box
            at={[110.2, 11, 45.8]}
            size={[10, 1.6, 0.8]}
            fill="fill-schiefer"
          />
          <Box
            at={[121.4, 11, 45.4]}
            size={[1.6, 4, 1.6]}
            fill="fill-holz"
            grain="y"
            seed={32}
          />
          <Box
            at={[118, 15, 44]}
            size={[8.4, 5, 4]}
            fill="fill-holz"
            grain="z"
            seed={34}
          />
        </g>

        <Flat
          points={[
            [20, FLOOR_Y, 2],
            [142, FLOOR_Y, 2],
            [146, FLOOR_Y, 44],
            [24, FLOOR_Y, 44],
          ]}
          className="fill-graphit/10"
        />
        {[...LEGS, ...FRONT_LEGS].map(([lx, , lz]) => (
          <Flat
            key={`${lx}-${lz}`}
            points={[
              [lx - 1, FLOOR_Y, lz - 1],
              [lx + 10, FLOOR_Y, lz - 1],
              [lx + 10, FLOOR_Y, lz + 8],
              [lx - 1, FLOOR_Y, lz + 8],
            ]}
            className="fill-graphit/15"
          />
        ))}

        {LEGS.map((leg, index) => (
          <Box
            key={leg.join("-")}
            at={leg}
            size={[7, 44, 7]}
            fill="fill-holz"
            grain="y"
            seed={40 + index}
          />
        ))}
        <Box
          at={[22, 82, 8]}
          size={[7, 5, 24]}
          fill="fill-holz"
          grain="z"
          seed={44}
        />
        <Box
          at={[125, 82, 8]}
          size={[7, 5, 24]}
          fill="fill-holz"
          grain="z"
          seed={46}
        />
        <Box
          at={[24, 79.5, 8]}
          size={[108, 2.5, 26]}
          fill="fill-holz-hell"
          grain="x"
          seed={48}
        />
        <Box
          at={[34, 76, 12]}
          size={[34, 3.5, 11]}
          fill="fill-holz-hell"
          grain="x"
          seed={50}
        />
        <Box
          at={[37, 72.5, 13]}
          size={[26, 3.5, 9]}
          fill="fill-holz"
          grain="x"
          seed={52}
        />
        <Box
          at={[40, 69, 14.5]}
          size={[18, 3.5, 7]}
          fill="fill-holz-hell"
          grain="x"
          seed={54}
        />
        <Box
          at={[88, 70.5, 13]}
          size={[22, 9, 12]}
          fill="fill-holz-dunkel"
          grain="x"
          seed={56}
        />
        <g className="@max-xs:hidden">
          <Box at={[89, 67, 18.5]} size={[1.2, 3.5, 1]} fill="fill-holz" />
          <Box at={[107.8, 67, 18.5]} size={[1.2, 3.5, 1]} fill="fill-holz" />
          <Box
            at={[89, 66, 18.5]}
            size={[20, 1.2, 1]}
            fill="fill-holz"
            grain="x"
            seed={58}
          />
        </g>
        {FRONT_LEGS.map((leg, index) => (
          <Box
            key={leg.join("-")}
            at={leg}
            size={[7, 44, 7]}
            fill="fill-holz"
            grain="y"
            seed={60 + index}
          />
        ))}
        <Box
          at={[29, 84, 3]}
          size={[96, 5, 3]}
          fill="fill-holz"
          grain="x"
          seed={64}
        />

        <Box
          at={TOP}
          size={[118, 8, 40]}
          fill="fill-holz"
          grain="x"
          seed={66}
        />
        {DOG_HOLES.map((hole) => (
          <Flat
            key={hole}
            points={[
              [hole, y, z + 4],
              [hole + 2.4, y, z + 4],
              [hole + 2.4, y, z + 6.4],
              [hole, y, z + 6.4],
            ]}
            className="fill-graphit/60"
          />
        ))}
        <Box
          at={[86, 36, 15]}
          size={[22, 6, 7]}
          fill="fill-holz-dunkel"
          grain="x"
          seed={68}
        />
        <Box at={[96, 32, 17]} size={[1.6, 4, 3]} fill="fill-schiefer" />
        <Box
          at={[100, 30, 17]}
          size={[5, 6, 3]}
          fill="fill-holz"
          grain="y"
          seed={70}
        />
        <Box
          at={[88.5, 32.5, 16.8]}
          size={[3.2, 3.5, 3.4]}
          fill="fill-holz"
          grain="y"
          seed={72}
        />
        <g className="@max-xs:hidden">
          <Shavings />
          <Box at={[60, 41.6, 8]} size={[20, 0.4, 1.8]} fill="fill-schiefer" />
          <Box
            at={[57.4, 40.6, 6.5]}
            size={[2.6, 1.4, 12]}
            fill="fill-holz-dunkel"
            grain="z"
            seed={74}
          />
          <Box
            at={[66, 41.2, 24]}
            size={[12, 0.8, 1.8]}
            fill="fill-tannengruen"
          />
          <Flat
            points={[
              [78, 41.6, 24],
              [80.4, 41.6, 24.9],
              [78, 41.6, 25.8],
            ]}
            className="fill-holz-hell"
          />
          <Flat
            points={[
              [36, y, z + 2],
              [40, y - 0.8, z + 2.5],
              [45, y - 1, z + 3.5],
              [49, y, z + 4.5],
              [46, y, z + 7],
              [39, y, z + 6.5],
            ]}
            className="fill-holz-hell"
          />
        </g>

        <Saw />
        <Box
          at={[24, 20, -3]}
          size={[14, 40, 3]}
          fill="fill-holz-hell"
          grain="y"
          seed={76}
        />
        <Flat
          points={[
            [24, 20, -1.75],
            [38, 20, -1.75],
            [38, 20, -1.25],
            [24, 20, -1.25],
          ]}
          className="fill-graphit/70"
        />
        <Flat
          points={[
            [38, 20, -1.75],
            [38, 20, -1.25],
            [38, 26.3, -1.25],
            [38, 26.3, -1.75],
          ]}
          className="fill-graphit/60"
        />
        <Box
          at={[19, 44, -9]}
          size={[22, 16, 6]}
          fill="fill-holz-dunkel"
          grain="x"
          seed={78}
        />
        <Box at={[27.6, 49.6, -11]} size={[4.8, 4.8, 2]} fill="fill-graphit" />
        <Box at={[17, 51.2, -12]} size={[26, 1.6, 1.6]} fill="fill-schiefer" />
        {[16.4, 43.6].map((end) => {
          const [cx, cy] = project([end, 52, -11.2]);
          return (
            <circle
              key={end}
              cx={cx}
              cy={cy}
              r={1.4}
              className="fill-graphit"
            />
          );
        })}

        <Flat
          points={[
            [33, FLOOR_Y, -9],
            [38, FLOOR_Y - 1, -10],
            [45, FLOOR_Y - 1.2, -9.5],
            [51, FLOOR_Y, -8],
            [46, FLOOR_Y, -4.5],
            [37, FLOOR_Y, -5],
          ]}
          className="fill-holz-hell"
        />
        <g className="@max-xs:hidden">
          {DUST.map(([dx, dy]) => {
            const [cx, cy] = project([dx, dy, -4]);
            return (
              <circle
                key={`${dx}-${dy}`}
                cx={cx}
                cy={cy}
                r={0.5}
                className="fill-holz-hell"
              />
            );
          })}
        </g>
      </ReliefStage>
      <Daylight />
    </>
  );
}
