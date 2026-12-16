import { FloorShadow, Line, type Point, Soft } from "./solid";

/*
 * Things of a household that stand in more than one drawing. The parts of
 * the furniture itself are in solid.tsx.
 */

/** A leaf of a plant, from its stem at the base out to its tip. */
export function Leaf({
  base: [bx, by],
  tip: [tx, ty, z],
  width,
  fill,
}: {
  base: Point;
  tip: Point;
  width: number;
  fill: string;
}) {
  const long = Math.hypot(tx - bx, ty - by);
  const nx = (-(ty - by) / long) * width;
  const ny = ((tx - bx) / long) * width;
  const at = (t: number, side: number): Point => [
    bx + (tx - bx) * t + nx * side,
    by + (ty - by) * t + ny * side,
    z,
  ];
  return (
    <Soft
      points={[
        at(0, 0),
        at(0, 0),
        at(0.35, 1),
        at(0.75, 0.8),
        at(1, 0),
        at(1, 0),
        at(0.75, -0.8),
        at(0.35, -1),
      ]}
      fill={fill}
    />
  );
}

/**
 * A pair of shoes on a board at y, the toes to the front at z. One unit is
 * 2 cm.
 */
export function Shoes({ at: [x, y, z], fill }: { at: Point; fill: string }) {
  return (
    <g>
      <FloorShadow y={y} x={[x - 1, x + 13]} z={[z - 2, z + 14]} />
      {[x, x + 5.6].map((left) => (
        <g key={left}>
          <Soft
            points={[
              [left + 2.4, y, z - 1.2],
              [left + 5, y, z - 0.6],
              [left + 5.4, y, z + 4],
              [left + 5, y, z + 13],
              [left + 5, y, z + 13],
              [left + 4.8, y - 5, z + 13],
              [left + 0.4, y - 5.2, z + 12],
              [left - 0.2, y - 3.6, z + 5.6],
              [left - 0.4, y - 2.2, z + 1],
              [left - 0.4, y, z - 0.8],
            ]}
            fill={fill}
          />
          <Soft
            points={[
              [left + 0.9, y - 4.4, z + 6.6],
              [left + 4.3, y - 4.4, z + 6.6],
              [left + 4.3, y - 4.4, z + 12.2],
              [left + 0.9, y - 4.4, z + 12.2],
            ]}
            fill="fill-graphit/70"
            edge={false}
          />
          <Line
            points={[
              [left, y - 0.9, z - 0.4],
              [left + 4.6, y - 0.9, z - 0.6],
            ]}
            className="stroke-weiss/60"
          />
        </g>
      ))}
    </g>
  );
}
