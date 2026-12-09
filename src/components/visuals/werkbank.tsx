import { Fill, Floor, Part, Stage } from "./parts";

const BLADE_LENGTH = 62;
const TOOTH = 3.1;

/** The teeth along the blade's lower edge, tip to heel. */
const TEETH = Array.from(
  { length: Math.floor(BLADE_LENGTH / TOOTH) },
  (_, index) =>
    `${index * TOOTH},0 ${index * TOOTH + TOOTH / 2},1.8 ${(index + 1) * TOOTH},0`,
).join(" ");

/**
 * A handsaw, drawn lying along x with its tip at the origin and the teeth
 * below, then turned so the tip sits in the cut. The box of the svg has
 * the proportions of its Part in the stage (36 x 34.5 of a 1.6 stage), so
 * the tip lands on the kerf.
 */
function Saw() {
  return (
    <svg
      viewBox="0 0 120 72"
      aria-hidden="true"
      focusable="false"
      className="absolute inset-0 size-full"
    >
      <g transform="translate(42 66) rotate(-25)">
        <polygon
          points={`0,0 ${BLADE_LENGTH},0 ${BLADE_LENGTH},-16 0,-5`}
          className="fill-schiefer"
        />
        <polygon points={TEETH} className="fill-schiefer" />
        <path
          d="M58 -20 H76 Q82 -20 82 -14 V0 Q82 6 76 6 H62 Q58 6 58 2 Z M64 -14 V-2 H75 V-14 Z"
          fillRule="evenodd"
          className="fill-holz-dunkel"
        />
      </g>
    </svg>
  );
}

/** Sawdust in the light under the cut: x, y of each grain in the stage. */
const DUST = [
  [74, 50],
  [77.5, 56],
  [75, 63],
  [79, 68],
  [76.5, 74],
] as const;

/**
 * Hero: a workbench with a board clamped in the vice, a handsaw in the
 * cut, sawdust falling in a band of daylight. Work in progress without a
 * person: hands drawn in code would look childish (analysis, 2.4).
 */
export function Werkbank() {
  return (
    <>
      <Floor />
      <Stage ratio={1.6} maxWidth={86} maxHeight={70}>
        <Part x={7} y={46} w={7} h={54} className="bg-holz-dunkel wood" />
        <Part x={86} y={46} w={7} h={54} className="bg-holz-dunkel wood" />
        <Part
          x={7}
          y={80}
          w={86}
          h={5}
          className="bg-holz-dunkel wood-across"
        />
        <Part x={0} y={38} w={100} h={9} className="bg-holz wood-across" />
        <Part
          x={89}
          y={35.6}
          w={8}
          h={2.4}
          className="rounded-t-full bg-holz-hell"
        />
        <Part x={60} y={0} w={36} h={34.5}>
          <Saw />
        </Part>
        <Part x={4} y={30} w={84} h={8} className="bg-holz-hell wood-across" />
        <Part x={72.3} y={30} w={0.7} h={5} className="bg-holz-dunkel" />
        <Part x={2} y={31} w={6} h={22} className="rounded bg-graphit" />
        <Part x={4.4} y={50} w={1.2} h={13} className="bg-schiefer" />
        <div className="@max-xs:hidden">
          {DUST.map(([x, y]) => (
            <Part
              key={`${x}-${y}`}
              x={x}
              y={y}
              w={0.9}
              h={1.44}
              className="rounded-full bg-holz-hell"
            />
          ))}
          <Part
            x={70}
            y={97}
            w={11}
            h={3}
            className="rounded-t-full bg-holz-hell"
          />
        </div>
      </Stage>
      <Fill className="sunlight" />
    </>
  );
}
