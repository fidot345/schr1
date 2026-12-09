import { Fill, Floor, Part, Stage } from "./parts";

/** Top edges of the four horizontal panels (Füllungen). */
const PANELS = [11, 32, 53, 74] as const;

/**
 * Türen: a wooden door in its frame, four horizontal panels, a lever handle
 * on a rose, a slanting band of low sun across the picture.
 */
export function Tuer() {
  return (
    <>
      <Floor />
      <Stage ratio={0.56} maxWidth={70} maxHeight={80}>
        <Part x={0} y={0} w={100} h={100} className="bg-holz-dunkel wood" />
        <Part x={7} y={4.5} w={86} h={95.5} className="bg-holz wood" />
        {PANELS.map((y) => (
          <Part
            key={y}
            x={20}
            y={y}
            w={60}
            h={15}
            className="border border-holz-dunkel bg-holz wood-across"
          />
        ))}
        <Part x={80} y={49} w={4} h={7} className="rounded bg-graphit" />
        <Part x={71} y={51.2} w={12} h={1.8} className="rounded bg-graphit" />
      </Stage>
      <Fill className="sunlight" />
    </>
  );
}
