import { Fill, FLOOR, Floor, Part, Stage } from "./parts";

const CEILING = 16;
/** Left edges of the beams under the ceiling, seen end-on. */
const BEAMS = [4, 24, 44, 64, 84] as const;
const SKIRTING = 2.5;

/**
 * Innenausbau: a wall in upright wooden boards up to a white ceiling with
 * beams, a skirting board, a doorway into a bright room, daylight.
 */
export function Ausbau() {
  return (
    <>
      <Fill className="bg-holz-hell wood" />
      <Fill className="panelling" />
      <Part
        x={0}
        y={0}
        w={100}
        h={CEILING}
        className="border-b border-linie bg-weiss"
      />
      {BEAMS.map((x) => (
        <Part key={x} x={x} y={CEILING} w={8} h={6} className="bg-holz wood" />
      ))}
      <Part
        x={0}
        y={100 - FLOOR - SKIRTING}
        w={100}
        h={SKIRTING}
        className="bg-holz-dunkel wood-across"
      />
      <Floor />
      <Stage ratio={0.5} maxWidth={30} maxHeight={62} center={68}>
        <Part x={0} y={0} w={100} h={100} className="bg-holz-dunkel wood" />
        <Part x={9} y={5} w={82} h={95} className="bg-papier" />
        <Part x={9} y={5} w={82} h={95} className="sunlight" />
      </Stage>
      <Fill className="sunlight" />
    </>
  );
}
