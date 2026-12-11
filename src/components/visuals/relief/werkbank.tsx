import { Daylight } from "../parts";
import {
  Box,
  DEPTH_Y,
  Face,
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

/** The drawing, 160 x 100 units: about a 1.6 m bench at 1 cm a unit. */
const VIEW = [160, 100] as const;
/** The floor at the front (z = 0) and how deep the wall stands behind it. */
const FLOOR_Y = 94;
const WALL_Z = 48;
const WALL_LINE = VIEW[1] - (FLOOR_Y - WALL_Z * DEPTH_Y);

/** The bench top: front left corner, length, thickness and depth. */
const TOP: Point = [18, 42, 0];
const TOP_SIZE = [118, 8, 40] as const;
/**
 * The top is glued up from five strips, oak and beech in turn, from the
 * back to the front: the back ones show their tops and their end grain.
 */
const STRIPS = [
  { z: 32, fill: "fill-holz" },
  { z: 24, fill: "fill-holz-hell" },
  { z: 16, fill: "fill-holz" },
  { z: 8, fill: "fill-holz-hell" },
  { z: 0, fill: "fill-holz" },
] as const;
const STRIP = 8;
const LEGS: readonly Point[] = [
  [22, 50, 32],
  [125, 50, 32],
];
const FRONT_LEGS: readonly Point[] = [
  [22, 50, 1],
  [125, 50, 1],
];
const DOG_HOLES = Array.from({ length: 9 }, (_, index) => 50 + index * 10);
/** The bench dog stands up in the last hole, a stop for planing. */
const DOG = 130;
/** The shelf below: slats with gaps between them. */
const SLATS = [28.25, 21.5, 14.75, 8] as const;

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

/** The shadow a part on the wall casts on it: down and to the right. */
function WallShadow({
  x,
  y,
  w,
  h,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
}) {
  return (
    <Flat
      points={[
        [x + 1, y + 1.4, WALL_Z],
        [x + w + 1, y + 1.4, WALL_Z],
        [x + w + 1, y + h + 1.4, WALL_Z],
        [x + 1, y + h + 1.4, WALL_Z],
      ]}
      className="fill-graphit/10"
    />
  );
}

/** A chisel on the rail: handle, steel ferrule and blade, a bright bevel. */
function Chisel({
  x,
  width,
  seed,
}: {
  x: number;
  width: number;
  seed: number;
}) {
  const z = 45.5;
  return (
    <g>
      <WallShadow x={x} y={11} w={2.6} h={15} />
      <Box
        at={[x, 11, z]}
        size={[2.6, 7.6, 1.4]}
        fill="fill-holz"
        grain="y"
        seed={seed}
      />
      <Box
        at={[x - 0.1, 18.6, z - 0.1]}
        size={[2.8, 1.2, 1.6]}
        fill="fill-schiefer"
        metal
      />
      <Face
        corners={[
          [x + 1.3 - width / 2, 19.8, z + 0.3],
          [x + 1.3 + width / 2, 19.8, z + 0.3],
          [x + 1.3 + width / 2, 26, z + 0.3],
          [x + 1.3 - width / 2, 26, z + 0.3],
        ]}
        fill="fill-schiefer"
        metal
      />
      <Line
        points={[
          [x + 1.3 - width / 2, 25.2, z + 0.3],
          [x + 1.3 + width / 2, 25.2, z + 0.3],
        ]}
        className="stroke-weiss/70"
      />
    </g>
  );
}

/** An F-clamp hanging on the wall: steel bar, two jaws, a beech handle. */
function Clamp({ x, jaw, seed }: { x: number; jaw: number; seed: number }) {
  const z = 46.2;
  return (
    <g>
      <WallShadow x={x - 5} y={8} w={6} h={jaw + 9 - 8} />
      <Box at={[x, 8, z]} size={[1, 30, 0.6]} fill="fill-schiefer" metal />
      <Box
        at={[x - 5, 8, z - 0.5]}
        size={[6, 2.2, 1.6]}
        fill="fill-graphit"
        metal
      />
      <Box
        at={[x - 5, jaw, z - 0.5]}
        size={[6, 2.2, 1.6]}
        fill="fill-graphit"
        metal
      />
      <Box
        at={[x - 4.6, jaw + 2.2, z - 0.3]}
        size={[1.6, 6.5, 1.2]}
        fill="fill-holz-hell"
        grain="y"
        seed={seed}
      />
      <Screw at={[x - 3.8, jaw + 1.1, z - 0.5]} r={0.45} slot={false} />
    </g>
  );
}

/** A carpenter's handsaw, with a handle of some thickness and two screws. */
function Saw() {
  const [x, y] = project(SAW_TIP);
  const [dx, dy] = project([0, 0, 2.5]);
  const blade = `0,0 ${BLADE},0 ${BLADE},-12 0,-4.5`;
  return (
    <g transform={`translate(${x} ${y}) rotate(-12)`}>
      <polygon points={blade} className="fill-schiefer" />
      <polygon points={TEETH} className="fill-schiefer" />
      <polygon points={blade} className={paint("metal")} />
      <polygon points={TEETH} className="fill-graphit/30 stroke-graphit/40" />
      <line
        x1={0}
        y1={-4.3}
        x2={BLADE}
        y2={-11.8}
        className="stroke-weiss/60"
      />
      <line
        x1={6}
        y1={-1.6}
        x2={BLADE - 6}
        y2={-1.6}
        className="stroke-weiss/30"
      />
      <path
        d={HANDLE}
        transform={`translate(${dx} ${dy})`}
        fillRule="evenodd"
        className="fill-holz-dunkel"
      />
      <path d={HANDLE} fillRule="evenodd" className="fill-holz" />
      <path d={HANDLE} fillRule="evenodd" className={paint("front")} />
      <path
        d="M56.2 -1 V-13.4 Q56.2 -13.8 57 -13.8 H68.8 Q72.8 -13.8 72.8 -10"
        className="fill-none stroke-weiss/45"
      />
      <path
        d={HANDLE}
        fillRule="evenodd"
        className="fill-none stroke-graphit/30"
      />
      {[-11.5, 1].map((cy) => (
        <g key={cy}>
          <circle cx={57.5} cy={cy} r={0.9} className="fill-holz-hell" />
          <circle
            cx={57.5}
            cy={cy}
            r={0.9}
            className={`${paint("sheen")} stroke-graphit/30`}
          />
        </g>
      ))}
    </g>
  );
}

/**
 * A curl of a shaving: a ribbon that winds in on itself, its lit outside
 * in Holz hell and the inside of the curl darker. Drawn in the plane of
 * the picture, at the size of the drawing (relief-ribbon), like a part.
 */
const CURL = "M0 .4C.4-2.2 4.6-2.6 5-.4C5.3 1.3 3.2 1.9 2.5.9";

/** Curls of shavings, each turned and sized a little differently. */
function Shavings({ at }: { at: readonly (readonly [...Point, number])[] }) {
  return (
    <g>
      {at.map(([px, py, pz, turn]) => {
        const [x, y] = project([px, py, pz]);
        const place = `translate(${x} ${y}) rotate(${turn}) scale(${0.8 + (Math.abs(turn) % 3) * 0.12})`;
        return (
          <g key={`${px}-${pz}`} transform={place}>
            <path
              d={CURL}
              className="relief-ribbon fill-none stroke-holz-hell"
              strokeWidth={0.9}
            />
            <path
              d={CURL}
              transform="translate(0.2 0.25)"
              className="relief-ribbon fill-none stroke-holz/70"
              strokeWidth={0.3}
            />
          </g>
        );
      })}
    </g>
  );
}

/** A soft heap of sawdust on a surface at height y, around x and z. */
function Heap({
  x,
  y,
  z,
  w,
  d,
}: {
  x: number;
  y: number;
  z: number;
  w: number;
  d: number;
}) {
  return (
    <g>
      <Flat
        points={[
          [x - w / 2, y, z - d / 2],
          [x + w / 2, y, z - d / 2],
          [x + w / 2, y, z + d / 2],
          [x - w / 2, y, z + d / 2],
        ]}
        className={paint("dust")}
      />
      <Flat
        points={[
          [x - w / 4, y, z - d / 6],
          [x, y - 0.8, z - d / 8],
          [x + w / 4, y, z],
          [x, y, z + d / 6],
        ]}
        className="fill-holz-hell/80"
      />
    </g>
  );
}

/** The things on the wall behind the bench; small frames leave them out. */
function Wall() {
  return (
    <g className="@max-xs:hidden">
      <WallShadow x={84} y={8} w={44} h={3} />
      <Box
        at={[84, 8, 45]}
        size={[44, 3, 2]}
        fill="fill-holz-dunkel"
        grain="x"
        seed={3}
      />
      <Screw at={[86, 9.5, 45]} r={0.5} />
      <Screw at={[126, 9.5, 45]} r={0.5} />
      <Chisel x={88} width={2.2} seed={20} />
      <Chisel x={94} width={1.6} seed={22} />
      <Chisel x={100} width={1} seed={24} />

      <WallShadow x={108} y={11} w={12} h={12} />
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
        metal
      />
      <Screw
        at={[109.1, 13, 45.5]}
        r={0.35}
        slot={false}
        className="fill-holz-hell"
      />
      <Screw
        at={[109.1, 20, 45.5]}
        r={0.35}
        slot={false}
        className="fill-holz-hell"
      />

      <WallShadow x={118} y={11} w={8.4} h={9} />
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
        fill="fill-holz-hell"
        grain="z"
        seed={34}
      />

      <Box at={[134.4, 6, 45]} size={[1.4, 1.4, 3]} fill="fill-holz-dunkel" />
      <Clamp x={135.5} jaw={27} seed={36} />
      <Clamp x={139.5} jaw={23} seed={38} />
    </g>
  );
}

/** The shelf below the top: slats, offcuts and a tool box. */
function Shelf() {
  return (
    <g>
      {SLATS.map((z, index) => (
        <Box
          key={z}
          at={[24, 79.5, z]}
          size={[108, 2.5, 5.75]}
          fill="fill-holz-hell"
          grain="x"
          hide={z === 8 ? [] : ["front"]}
          seed={48 + index * 3}
        />
      ))}
      <FloorShadow y={79.5} x={[33, 70]} z={[11, 25]} />
      <Box
        at={[34, 76, 12]}
        size={[34, 3.5, 11]}
        fill="fill-holz-hell"
        species="spruce"
        grain="x"
        knots={2}
        seed={60}
      />
      <Box
        at={[37, 72.5, 13]}
        size={[26, 3.5, 9]}
        fill="fill-holz"
        grain="x"
        seed={63}
      />
      <Box
        at={[40, 69, 14.5]}
        size={[18, 3.5, 7]}
        fill="fill-holz-dunkel"
        grain="x"
        seed={66}
      />

      <FloorShadow y={79.5} x={[86, 112]} z={[11, 27]} />
      <Box
        at={[88, 70.5, 13]}
        size={[22, 9, 12]}
        fill="fill-holz-dunkel"
        grain="x"
        seed={69}
      />
      {[71.4, 74.2, 77].map((dovetail) => (
        <Flat
          key={dovetail}
          points={[
            [108.6, dovetail, 13],
            [110, dovetail - 0.3, 13],
            [110, dovetail + 1.7, 13],
            [108.6, dovetail + 1.4, 13],
          ]}
          className="fill-graphit/25"
        />
      ))}
      <g className="@max-xs:hidden">
        <Box at={[89, 67, 18.5]} size={[1.2, 3.5, 1]} fill="fill-holz-hell" />
        <Box
          at={[107.8, 67, 18.5]}
          size={[1.2, 3.5, 1]}
          fill="fill-holz-hell"
        />
        <Box
          at={[89, 66, 18.5]}
          size={[20, 1.2, 1]}
          fill="fill-holz-hell"
          grain="x"
          seed={72}
        />
      </g>
    </g>
  );
}

/** The bench top, glued up from strips, with dog holes and a bench dog. */
function Top() {
  const [x, y] = TOP;
  const [length, thickness] = TOP_SIZE;
  return (
    <g>
      {STRIPS.map(({ z, fill }, index) => (
        <Box
          key={z}
          at={[x, y, z]}
          size={[length, thickness, STRIP]}
          fill={fill}
          grain="x"
          knots={z === 0 ? 1 : 0}
          hide={z === 0 ? [] : ["front"]}
          seed={80 + index * 5}
        />
      ))}
      {DOG_HOLES.map((hole) => (
        <g key={hole}>
          <Flat
            points={[
              [hole, y, 2.8],
              [hole + 2.4, y, 2.8],
              [hole + 2.4, y, 5.2],
              [hole, y, 5.2],
            ]}
            className="fill-graphit/60"
          />
          <Flat
            points={[
              [hole + 0.4, y, 5.2],
              [hole + 2.4, y, 5.2],
              [hole + 2.4, y + 0.5, 5.2],
              [hole + 0.4, y + 0.5, 5.2],
            ]}
            className="fill-holz-dunkel/60"
          />
        </g>
      ))}
      <Box
        at={[DOG + 0.2, y - 2.5, 3]}
        size={[2, 2.5, 2]}
        fill="fill-holz-hell"
        grain="y"
        seed={106}
      />
    </g>
  );
}

/** A German smoothing plane of beech: horn, wedge, iron and its shavings. */
function Plane() {
  return (
    <g>
      <FloorShadow y={42} x={[84, 111]} z={[13, 24]} />
      <Box
        at={[86, 36, 15]}
        size={[22, 6, 7]}
        fill="fill-holz-hell"
        grain="x"
        seed={110}
      />
      <Flat
        points={[
          [94.4, 36, 16.2],
          [96.8, 36, 16.2],
          [96.8, 36, 20.8],
          [94.4, 36, 20.8],
        ]}
        className="fill-graphit/55"
      />
      <Box
        at={[88, 31, 16.8]}
        size={[3.2, 5, 3.4]}
        fill="fill-holz-hell"
        grain="y"
        seed={113}
      />
      <Box
        at={[97, 30.6, 17.2]}
        size={[1.4, 5.4, 2.6]}
        fill="fill-schiefer"
        metal
      />
      <Box
        at={[98.4, 30.2, 17]}
        size={[3.6, 5.8, 3]}
        fill="fill-holz-dunkel"
        grain="y"
        seed={116}
      />
    </g>
  );
}

/** The small tools on the top: a square, a pencil, a marking gauge. */
function Tools() {
  return (
    <g className="@max-xs:hidden">
      <Shavings
        at={[
          [111, 41.4, 14, -10],
          [115.5, 41.6, 20, 25],
          [109.5, 41.6, 26, -35],
          [101, 30.6, 19, 15],
        ]}
      />
      <FloorShadow y={42} x={[56, 81]} z={[6, 19]} />
      <Box
        at={[60, 41.6, 8]}
        size={[20, 0.4, 1.8]}
        fill="fill-schiefer"
        metal
      />
      <Box
        at={[57.4, 40.6, 6.5]}
        size={[2.6, 1.4, 12]}
        fill="fill-holz-dunkel"
        grain="z"
        seed={74}
      />
      {[9, 15].map((rivet) => (
        <Screw
          key={rivet}
          at={[58.7, 40.6, rivet]}
          r={0.35}
          slot={false}
          className="fill-holz-hell"
        />
      ))}
      <Box at={[66, 41.2, 24]} size={[12, 0.8, 1.8]} fill="fill-tannengruen" />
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
          [79.6, 41.6, 24.6],
          [80.4, 41.6, 24.9],
          [79.6, 41.6, 25.2],
        ]}
        className="fill-graphit"
      />
      <FloorShadow y={42} x={[114, 131]} z={[20, 31]} />
      <Box
        at={[116, 40.6, 25]}
        size={[13, 1.4, 1.4]}
        fill="fill-holz-hell"
        grain="x"
        seed={120}
      />
      <Box
        at={[119, 37.6, 23.4]}
        size={[3, 4.4, 4.2]}
        fill="fill-holz-dunkel"
        grain="y"
        seed={122}
      />
      <Heap x={44} y={42} z={4.5} w={14} d={7} />
    </g>
  );
}

/** The front vise: a walnut chop, a steel screw, a beech tommy bar. */
function Vise() {
  return (
    <g>
      <Box
        at={[19, 44, -9]}
        size={[22, 16, 6]}
        fill="fill-holz-dunkel"
        grain="x"
        seed={78}
      />
      {[21, 36.6].map((guide) => (
        <Face
          key={guide}
          corners={[
            [guide, 56, -9],
            [guide + 2.4, 56, -9],
            [guide + 2.4, 58.4, -9],
            [guide, 58.4, -9],
          ]}
          fill="fill-holz-hell"
          cut
        />
      ))}
      <Box
        at={[27.6, 49.6, -11]}
        size={[4.8, 4.8, 2]}
        fill="fill-schiefer"
        metal
      />
      <Screw at={[30, 52, -11]} r={1.3} slot={false} className="fill-graphit" />
      <Box
        at={[17, 51.2, -12]}
        size={[26, 1.6, 1.6]}
        fill="fill-holz-hell"
        grain="x"
        seed={124}
      />
      {[16.4, 43.6].map((end) => (
        <Screw
          key={end}
          at={[end, 52, -11.2]}
          r={1.4}
          slot={false}
          className="fill-holz-hell"
        />
      ))}
    </g>
  );
}

/** The spruce board in the vise, a tenon scribed on it, the cut begun. */
function Board() {
  return (
    <g>
      <Box
        at={[24, 20, -3]}
        size={[14, 40, 3]}
        fill="fill-holz-hell"
        species="spruce"
        grain="y"
        knots={2}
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
      <Line
        points={[
          [24.4, 26.3, -3],
          [37.6, 26.3, -3],
        ]}
        className="stroke-graphit/45"
      />
      <Line
        points={[
          [28.5, 20.4, -3],
          [28.5, 26.3, -3],
        ]}
        className="stroke-graphit/45"
      />
    </g>
  );
}

/**
 * Hero, in relief: a joiner's bench in a workshop. A spruce board stands
 * in the front vise with a tenon scribed and half cut, the handsaw rests
 * in the cut, sawdust falls to the floor. The top is glued up from oak
 * and beech, with dog holes and a bench dog; on it a beech plane with
 * shavings, a square, a pencil and a marking gauge. On the shelf below
 * offcuts of spruce, oak and walnut and a dovetailed tool box; on the
 * wall a rail with chisels, a square, a mallet and two clamps. Work in
 * progress without a person (docs/css-visuals-analysis.md, 2.4). Small
 * frames leave out the small tools and the dust.
 */
export function WerkbankRelief() {
  return (
    <>
      <ReliefFloor surface="bg-linie floor-joints" />
      <ReliefStage
        size={VIEW}
        maxWidth={92}
        maxHeight={70}
        wallLine={WALL_LINE}
      >
        <Wall />
        <Flat
          points={[
            [128, 46, WALL_Z],
            [142, 52, WALL_Z],
            [142, FLOOR_Y, WALL_Z],
            [128, FLOOR_Y, WALL_Z],
          ]}
          className={paint("cast")}
        />
        <Flat
          points={[
            [24, 47, WALL_Z],
            [130, 47, WALL_Z],
            [130, 62, WALL_Z],
            [24, 62, WALL_Z],
          ]}
          className={paint("occlusion")}
        />
        <FloorShadow y={FLOOR_Y} x={[12, 146]} z={[-4, 48]} />
        {[...LEGS, ...FRONT_LEGS].map(([lx, , lz]) => (
          <FloorShadow
            key={`${lx}-${lz}`}
            y={FLOOR_Y}
            x={[lx - 2.5, lx + 10.5]}
            z={[lz - 2.5, lz + 9.5]}
          />
        ))}

        {LEGS.map((leg, index) => (
          <Box
            key={leg.join("-")}
            at={leg}
            size={[7, 44, 7]}
            fill="fill-holz"
            grain="y"
            hide={["top"]}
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
        <Shelf />
        {FRONT_LEGS.map((leg, index) => (
          <Box
            key={leg.join("-")}
            at={leg}
            size={[7, 44, 7]}
            fill="fill-holz"
            grain="y"
            hide={["top"]}
            knots={index}
            seed={60 + index}
          />
        ))}
        <Face
          corners={[
            [132, 84, 3],
            [132, 84, 6],
            [132, 89, 6],
            [132, 89, 3],
          ]}
          fill="fill-holz"
          facing="side"
          cut
        />
        {[3.9, 4.9].map((wedge) => (
          <Flat
            key={wedge}
            points={[
              [132, 84.2, wedge],
              [132, 84.2, wedge + 0.35],
              [132, 88.8, wedge + 0.25],
              [132, 88.8, wedge + 0.1],
            ]}
            className="fill-holz-dunkel"
          />
        ))}
        <Box
          at={[29, 84, 3]}
          size={[96, 5, 3]}
          fill="fill-holz"
          grain="x"
          seed={64}
        />
        <Flat
          points={[
            [29, 50, 1],
            [125, 50, 1],
            [125, 54, 1],
            [29, 54, 1],
          ]}
          className={paint("occlusion")}
        />

        <Top />
        <Plane />
        <Tools />

        <Saw />
        <Board />
        <Vise />

        <Heap x={42} y={FLOOR_Y} z={-4} w={16} d={7} />
        <g className="@max-xs:hidden">
          <Shavings
            at={[
              [137, FLOOR_Y - 0.6, -1, 20],
              [142, FLOOR_Y - 0.4, 4, -25],
              [53, FLOOR_Y - 0.4, -2, 40],
            ]}
          />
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
      <ReliefVignette />
    </>
  );
}
