import { Daylight, Fill, FLOOR, Floor, Part, Stage } from "./parts";

const CEILING = 16;
/** Left edges of the beams under the ceiling, seen end-on. */
const BEAMS = [4, 24, 44, 64, 84] as const;
const SKIRTING = 2.5;

/**
 * Innenausbau: a wall in upright wooden boards up to a light ceiling with
 * beams, a skirting board on a wooden floor, a doorway into the next room
 * (the Moos of the wall beyond), daylight. Ceiling and doorway are token
 * colors darker than Papier, so their shapes read on a light page.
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
        className="border-b border-feldrand bg-linie"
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
      <Floor surface="bg-holz wood-across" />
      <Stage ratio={0.5} maxWidth={30} maxHeight={62} center={68}>
        <Part x={0} y={0} w={100} h={100} className="bg-holz-dunkel wood" />
        <Part x={9} y={5} w={82} h={95} className="bg-moos" />
        <Part x={9} y={5} w={82} h={95} className="sunlight" />
      </Stage>
      <Daylight />
    </>
  );
}
