import type { ReactNode } from "react";
import type { Floor, Motif } from "@/components/visuals";

/**
 * Height of the floor band, in % of the frame: every drawing stands on it,
 * the floor fills it.
 */
export const FLOOR = 14;

/**
 * The floors in relief, patterns of globals.css over a token color: the
 * slabs of a workshop, tiles, boards of oak and of light wood.
 */
const FLOORS: Record<Floor, string> = {
  joints: "bg-linie floor-joints",
  tiles: "bg-linie floor-tiles",
  boards: "bg-holz floor-boards",
  "light-boards": "bg-holz-hell floor-boards",
};

const round = (value: number): number => Math.round(value * 100) / 100;

/** A share as a percentage for a style. */
const percent = (part: number, whole: number): string =>
  `${round((part / whole) * 100)}%`;

type ReliefRoomProps = {
  motif: Motif;
  /** The file of the drawing: an img, placed by drawingPlacement. */
  children: ReactNode;
};

/**
 * The room a drawing in relief stands in, as markup of the page: the floor
 * along the bottom, the drawing on it (the file of src/lib/visual-files.ts,
 * as large as the frame allows within maxWidth and maxHeight and always in
 * its own proportions; the frame is a size container), the band of
 * daylight on the wall and the corners a little darker. The drawing stands
 * nearer than the wall (relief-near), so a tilt of the scene moves it
 * against the wall a little.
 */
export function ReliefRoom({ motif, children }: ReliefRoomProps) {
  const { size, maxWidth, maxHeight, wallLine, center = 50 } = motif;
  const [width, height] = size;
  const ratio = width / height;
  const drawnHeight = `min(${round(maxWidth / ratio)}cqw, ${maxHeight}cqh)`;

  return (
    <>
      <div
        className={`absolute border-t border-feldrand ${FLOORS[motif.floor]}`}
        style={{
          left: "-10%",
          width: "120%",
          bottom: "-10%",
          height: `${FLOOR + 10}%`,
        }}
      />
      {/* A soft shadow on the floor in front of the skirting board. */}
      <div
        className="absolute bg-linear-to-b from-graphit/15 to-transparent"
        style={{
          left: "-10%",
          width: "120%",
          bottom: `${FLOOR - 3}%`,
          height: "3%",
        }}
      />
      {/* The skirting board in Weiß marks where the wall stands. */}
      <div
        className="absolute border-t border-linie bg-weiss"
        style={{
          left: "-10%",
          width: "120%",
          bottom: `${FLOOR}%`,
          height: "1.5%",
        }}
      />
      <div
        className="relief-near absolute -translate-x-1/2"
        style={{
          left: `${center}%`,
          bottom: `calc(${FLOOR}% - ${round(wallLine / height)} * ${drawnHeight})`,
          width: `min(${maxWidth}cqw, ${round(maxHeight * ratio)}cqh)`,
          aspectRatio: String(round(ratio)),
        }}
      >
        {children}
      </div>
      {motif.daylight && (
        <div
          className="sunlight absolute inset-x-0 top-0"
          style={{ bottom: `${FLOOR}%` }}
        />
      )}
      <div className="relief-vignette pointer-events-none absolute inset-0" />
    </>
  );
}

/**
 * Where the file of a drawing lies over its size: it takes in what reaches
 * past (bounds), so it starts left of and above the size and is larger.
 */
export const drawingPlacement = ({
  size: [width, height],
  bounds: [left, top, right, bottom],
}: Motif) => ({
  left: percent(left, width),
  top: percent(top, height),
  width: percent(right - left, width),
  height: percent(bottom - top, height),
});
