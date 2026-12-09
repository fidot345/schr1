import { Fragment } from "react";
import { Floor, Part, Stage } from "./parts";

const ROW_END = 77.5;
const GAP = 0.6;
const FRONT_TOP = 61.4;
const FRONT_HEIGHT = 34.2;
const FRONT_WIDTH = (ROW_END - 0.8 - 3 * GAP) / 4;

/** The four fronts of the base row; the middle two are drawers. */
const FRONTS = [0, 1, 2, 3].map((index) => ({
  x: 0.4 + index * (FRONT_WIDTH + GAP),
  drawers: index === 1 || index === 2,
}));

/** Top edges of the two open shelves. */
const SHELVES = [10, 31] as const;

/**
 * Küchen: a row of base units with handleless fronts and drawers under a
 * worktop, two open shelves lit from below, a tall unit on the right,
 * a tiled floor. Things on the shelves and the tap only in larger frames.
 */
export function Kueche() {
  return (
    <>
      <Floor surface="bg-linie tiles" />
      <Stage ratio={1.75} maxWidth={90} maxHeight={74}>
        {SHELVES.map((y) => (
          <Fragment key={y}>
            <Part
              x={6}
              y={y + 2.6}
              w={64}
              h={9}
              className="bg-linear-to-b from-weiss/70 to-transparent"
            />
            <Part
              x={6}
              y={y}
              w={64}
              h={2.6}
              className="bg-holz-hell wood-across"
            />
          </Fragment>
        ))}
        <div className="@max-xs:hidden">
          <Part
            x={11}
            y={3}
            w={4}
            h={7}
            className="border border-linie bg-weiss"
          />
          <Part x={16} y={5} w={3} h={5} className="bg-tannengruen" />
          <Part x={50} y={2.5} w={2} h={7.5} className="bg-schiefer" />
          <Part x={52.4} y={3.5} w={2} h={6.5} className="bg-holz-dunkel" />
          <Part
            x={24}
            y={27.5}
            w={9}
            h={3.5}
            className="rounded-b-full bg-weiss"
          />
          <Part x={55} y={26} w={7} h={5} className="bg-holz wood" />
          <Part x={34} y={47} w={1} h={10} className="bg-graphit" />
          <Part x={34} y={47} w={4.5} h={1.4} className="bg-graphit" />
        </div>
        <Part x={0} y={57} w={ROW_END} h={4.4} className="bg-schiefer" />
        <Part x={0} y={61} w={ROW_END} h={35} className="bg-linie" />
        {FRONTS.map(({ x, drawers }) =>
          drawers ? (
            <Fragment key={x}>
              <Part
                x={x}
                y={FRONT_TOP}
                w={FRONT_WIDTH}
                h={10.4}
                className="bg-holz-hell wood"
              />
              <Part
                x={x}
                y={FRONT_TOP + 10.4 + GAP}
                w={FRONT_WIDTH}
                h={FRONT_HEIGHT - 10.4 - GAP}
                className="bg-holz-hell wood"
              />
            </Fragment>
          ) : (
            <Part
              key={x}
              x={x}
              y={FRONT_TOP}
              w={FRONT_WIDTH}
              h={FRONT_HEIGHT}
              className="bg-holz-hell wood"
            />
          ),
        )}
        <Part x={79} y={0} w={21} h={96} className="bg-linie" />
        <Part
          x={79.4}
          y={0.4}
          w={20.2}
          h={58.6}
          className="bg-holz-hell wood"
        />
        <Part x={79.4} y={59.6} w={20.2} h={36} className="bg-holz-hell wood" />
        <Part x={0} y={96} w={100} h={4} className="bg-schiefer" />
      </Stage>
    </>
  );
}
