import { Dimension, Floor, Part, Stage } from "./parts";

const DOOR_WIDTH = 32;
/** Left edges of the three doors; 0.8 between them shows the carcass. */
const DOORS = [1.2, 34, 66.8] as const;
/** The first two doors meet in the middle with their handles, the third opens alone. */
const HANDLES = [31.4, 35.8, 68.4] as const;

/**
 * Schränke & Möbel: a built-in wardrobe with three doors, slim handles and
 * a plinth, a dimension line over it. Straight lines, as the company builds.
 */
export function Schrank() {
  return (
    <>
      <Floor />
      <Stage ratio={0.95} maxWidth={80} maxHeight={74}>
        <Dimension x={0} y={0} w={100} />
        <Part x={0} y={7} w={100} h={87} className="bg-holz-dunkel" />
        {DOORS.map((x) => (
          <Part
            key={x}
            x={x}
            y={8.2}
            w={DOOR_WIDTH}
            h={84.6}
            className="bg-holz wood"
          />
        ))}
        {HANDLES.map((x) => (
          <Part
            key={x}
            x={x}
            y={42}
            w={0.9}
            h={16}
            className="rounded bg-graphit"
          />
        ))}
        <Part
          x={1.2}
          y={94}
          w={97.6}
          h={6}
          className="bg-holz-dunkel wood-across"
        />
      </Stage>
    </>
  );
}
