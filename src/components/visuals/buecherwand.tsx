import {
  Box,
  DEPTH_X,
  DEPTH_Y,
  Face,
  Flat,
  FloorShadow,
  Line,
  type Motif,
  type Point,
  paint,
  project,
  rect,
  Screw,
  Soft,
  seeded,
} from "./solid";
import { Leaf } from "./things";

/** The parts of the drawing, in its units. */
function Drawing() {
  return (
    <>
      <Ceiling />
      <Flat
        points={[
          [RIGHT, TOP, WALL],
          [RIGHT + 10, TOP + 7, WALL],
          [RIGHT + 10, FLOOR_Y, WALL],
          [RIGHT, FLOOR_Y, WALL],
        ]}
        className={paint("cast")}
      />
      <FloorShadow y={FLOOR_Y} x={[LEFT - 4, NICHE[0] + 4]} z={[-8, 8]} />
      <FloorShadow y={FLOOR_Y} x={[NICHE[1] - 4, RIGHT + 9]} z={[-8, 8]} />
      <Column left={COLUMNS[0]} shelf={0} />
      <Column left={COLUMNS[1]} shelf={1} />
      <Door />
      <OverDoor />
      <Column left={COLUMNS[2]} shelf={2} />
      <Column left={COLUMNS[3]} shelf={3} />
      <Outside />
    </>
  );
}

/** The drawing, 184 x 132 units: 2 cm a unit. */
const VIEW = [184, 132] as const;
/** The floor at the front of the bookcase (z = 0); the wall behind it. */
const FLOOR_Y = 126;
const WALL = 14;
const WALL_LINE = VIEW[1] - (FLOOR_Y - WALL * DEPTH_Y);

/** How far past the drawing the ceiling goes, for wide frames and a tilt. */
const FAR_LEFT = -230;
const FAR_RIGHT = 410;
const ABOVE = -80;

/** From the floor to the ceiling, round the door in the middle. */
const LEFT = 8;
const RIGHT = 172;
const TOP = 9;
const CROWN = 3;
const PLINTH = 121;
const WIDTH = 30;
const NICHE = [LEFT + 2 * WIDTH, RIGHT - 2 * WIDTH] as const;
const COLUMNS = [LEFT, LEFT + WIDTH, NICHE[1], NICHE[1] + WIDTH] as const;
/** Boards of 25 mm, as the text of the project says. */
const BOARD = 1.4;
/** The shelves of a column; below the last one stand the closed doors. */
const SHELVES = [29, 46.5, 64, 81.5, 99] as const;
/** The board over the door. */
const LINTEL = 27;

const DX = WALL * DEPTH_X;
const DY = WALL * DEPTH_Y;

const at = (value: number): string => String(Math.round(value * 10) / 10);

/** The ceiling above the wall, in Linie, lighter where the daylight is. */
function Ceiling() {
  const strip = (from: number, to: number): Point[] => [
    [FAR_LEFT, from, WALL],
    [FAR_RIGHT, from, WALL],
    [FAR_RIGHT, to, WALL],
    [FAR_LEFT, to, WALL],
  ];
  return (
    <g>
      <Flat points={strip(ABOVE, TOP)} className="fill-linie" />
      <Flat points={strip(TOP - 12, TOP)} className="fill-weiss/50" />
      <Line
        points={[
          [FAR_LEFT, TOP, WALL],
          [FAR_RIGHT, TOP, WALL],
        ]}
        className="stroke-feldrand"
      />
    </g>
  );
}

/**
 * The open compartments of one block, one above the other: the back, the
 * left wall and the boards, each as one path, and the shade under each
 * board. Like Recess, cut to the openings by calculation.
 */
function Compartments({
  left,
  right,
  rows,
}: {
  left: number;
  right: number;
  /** Top and bottom of each opening. */
  rows: readonly (readonly [number, number])[];
}) {
  const path = (
    part: (top: number, bottom: number) => readonly (readonly number[])[],
  ): string =>
    rows
      .map(([top, bottom]) =>
        part(top, bottom)
          .map(([x, y], index) => `${index ? "L" : "M"}${at(x)} ${at(y)}`)
          .concat("z")
          .join(""),
      )
      .join("");
  const back = path((top, bottom) => [
    [left, top],
    [right, top],
    [right, bottom],
    [left, bottom],
  ]);
  const wall = path((top, bottom) => [
    [left, top],
    [left + DX, top],
    [left + DX, bottom - DY],
    [left, bottom],
  ]);
  const board = path((_, bottom) => [
    [left, bottom],
    [left + DX, bottom - DY],
    [right, bottom - DY],
    [right, bottom],
  ]);
  return (
    <g>
      <path d={back} className="fill-weiss" />
      <path d={back} className="fill-graphit/20" />
      <path d={wall} className="fill-graphit/15 stroke-graphit/30" />
      <path d={board} className="fill-weiss stroke-graphit/30" />
      {rows.map(([top]) => (
        <Flat
          key={top}
          points={[
            [left, top, 0],
            [right, top, 0],
            [right, top + 7, 0],
            [left, top + 7, 0],
          ]}
          className={paint("occlusion")}
        />
      ))}
    </g>
  );
}

type Book = { x: number; y: number; w: number; h: number; fill: string };

/** The cloth of the spines, the common ones more than once. */
const CLOTH = [
  "fill-tannengruen",
  "fill-schiefer",
  "fill-holz-dunkel",
  "fill-linie",
  "fill-werkstatt",
  "fill-tannengruen",
  "fill-weiss",
  "fill-holz",
  "fill-graphit",
  "fill-holz-hell",
  "fill-tannengruen-dunkel",
  "fill-weiss",
  "fill-schiefer",
  "fill-moos",
  "fill-holz-dunkel",
] as const;

/** A row of books on a shelf, from x to x, small runs of one series. */
const rowOfBooks = (
  from: number,
  to: number,
  y: number,
  room: number,
  seed: number,
): Book[] => {
  const random = seeded(seed);
  const books: Book[] = [];
  let x = from;
  while (x < to - 1.4) {
    const run = random() < 0.3 ? 3 : 1;
    const fill = CLOTH[Math.floor(random() * CLOTH.length)];
    const w = 1.5 + random() * 1.9;
    const h = room * (0.66 + random() * 0.34);
    for (let volume = 0; volume < run && x + w <= to; volume += 1) {
      books.push({ x, y, w, h, fill });
      x += w;
    }
    if (x + w > to) break;
  }
  return books;
};

/** How deep the books are, and how far behind the edge of the board. */
const BOOK_Z = 1.5;
const BOOK_DEPTH = 9;

/**
 * Books, many of them: every spine, side and top of one cloth is one path,
 * so some hundred and fifty books stay a few kilobytes. All spines stand in
 * one plane and never cover each other; the tops and sides lie behind them.
 */
function Books({ books }: { books: readonly Book[] }) {
  const [sx, sy] = project([0, 0, BOOK_Z]);
  const dx = at(BOOK_DEPTH * DEPTH_X);
  const dy = at(BOOK_DEPTH * DEPTH_Y);
  const spine = ({ x, y, w, h }: Book): string =>
    `M${at(x + sx)} ${at(y + sy)}h${at(w)}v-${at(h)}h-${at(w)}z`;
  const top = ({ x, y, w, h }: Book): string =>
    `M${at(x + sx)} ${at(y - h + sy)}h${at(w)}l${dx}-${dy}h-${at(w)}z`;
  const side = (book: Book, index: number): string => {
    const { x, y, w, h } = book;
    const next = books[index + 1];
    const beside =
      next && next.y === y && Math.abs(next.x - x - w) < 0.1 ? next.h : 0;
    return beside >= h
      ? ""
      : `M${at(x + w + sx)} ${at(y - h + sy)}l${dx}-${dy}v${at(h - beside)}l-${dx} ${dy}z`;
  };
  const fills = [...new Set(books.map(({ fill }) => fill))];
  const of = (fill: string, part: (book: Book, index: number) => string) =>
    books.map((book, index) => (book.fill === fill ? part(book, index) : ""));
  const sides = books.map(side).join("");
  return (
    <g>
      <path
        d={books.map(top).join("")}
        className="fill-weiss stroke-graphit/30"
      />
      {fills.map((fill) => (
        <path key={fill} d={of(fill, side).join("")} className={fill} />
      ))}
      <path d={sides} className="fill-graphit/30" />
      {fills.map((fill) => (
        <path
          key={fill}
          d={of(fill, spine).join("")}
          className={`${fill} stroke-graphit/30`}
        />
      ))}
      <path
        d={books
          .filter(({ w, fill }) => w > 2 && !/weiss|linie|moos/.test(fill))
          .map(
            ({ x, y, w, h }) =>
              `M${at(x + sx + 0.4)} ${at(y - h * 0.8 + sy)}h${at(w - 0.8)}m0 1.2h-${at(w - 0.8)}`,
          )
          .join("")}
        className="fill-none stroke-weiss/60"
      />
    </g>
  );
}

/** Books lying on their side, the largest at the bottom. */
function Stack({
  x,
  y,
  fills,
}: {
  x: number;
  y: number;
  fills: readonly string[];
}) {
  return (
    <g>
      {fills.map((fill, index) => (
        <Box
          key={fill}
          at={[x + index * 0.5, y - 1.8 * (index + 1), 2]}
          size={[11 - index * 1.2, 1.8, 8]}
          fill={fill}
        />
      ))}
    </g>
  );
}

/** A vase in clay. */
function Vase({ x, y, fill }: { x: number; y: number; fill: string }) {
  const z = 5;
  return (
    <g>
      <FloorShadow y={y} x={[x - 4, x + 6]} z={[2, 11]} />
      <Soft
        points={[
          [x - 1.3, y - 9, z],
          [x - 1.3, y - 9, z],
          [x - 1, y - 7, z],
          [x - 3.8, y - 4.6, z],
          [x - 2.6, y, z],
          [x - 1.6, y, z],
          [x + 1.6, y, z],
          [x + 2.6, y, z],
          [x + 3.8, y - 4.6, z],
          [x + 1, y - 7, z],
          [x + 1.3, y - 9, z],
          [x + 1.3, y - 9, z],
        ]}
        fill={fill}
      />
    </g>
  );
}

/** A plant whose leaves hang over the edge of the board. */
function Plant({ x, y }: { x: number; y: number }) {
  const z = 4;
  const leaves = [
    [-6, 1.4, "fill-tannengruen"],
    [-4.6, -5, "fill-tannengruen-dunkel"],
    [-1.4, -7.4, "fill-tannengruen"],
    [2.4, -6.6, "fill-tannengruen-dunkel"],
    [5.6, -3.4, "fill-tannengruen"],
    [6.2, 3, "fill-tannengruen-dunkel"],
    [1, 4.4, "fill-tannengruen"],
  ] as const;
  const base = y - 5;
  return (
    <g>
      <FloorShadow y={y} x={[x - 5, x + 7]} z={[1, 12]} />
      <Box at={[x - 3, base, z]} size={[6, 5, 5]} fill="fill-werkstatt" />
      {leaves.map(([dx, dy, fill]) => (
        <Leaf
          key={`${dx}-${dy}`}
          base={[x, base, z]}
          tip={[x + dx, base + dy, z]}
          width={1.7}
          fill={fill}
        />
      ))}
    </g>
  );
}

/** A box with a lid, in beech or walnut. */
function Chest({
  x,
  y,
  width,
  height,
  fill,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  fill: string;
}) {
  return (
    <g>
      <Box
        at={[x, y - height, 2]}
        size={[width, height, 9]}
        fill={fill}
        grain="x"
        seed={Math.round(x + y)}
      />
      <Line
        points={[
          [x + 0.3, y - height + 2.4, 2],
          [x + width - 0.3, y - height + 2.4, 2],
        ]}
        className="stroke-graphit/30"
      />
    </g>
  );
}

/** A picture in a frame of oak, leaning at the back of a compartment. */
function Picture({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <Box at={[x, y - 11, 8]} size={[9, 11, 0.8]} fill="fill-holz" />
      <Flat
        points={[
          [x + 1, y - 10, 8],
          [x + 8, y - 10, 8],
          [x + 8, y - 1, 8],
          [x + 1, y - 1, 8],
        ]}
        className="fill-weiss"
      />
      <Flat
        points={[
          [x + 2, y - 2, 8],
          [x + 4.4, y - 7.4, 8],
          [x + 5.4, y - 5, 8],
          [x + 6, y - 6, 8],
          [x + 7.2, y - 2, 8],
        ]}
        className="fill-tannengruen/60"
      />
    </g>
  );
}

/**
 * What stands on each shelf of a column, from the top: runs of books (from
 * and to, in units from the left wall) and a few other things.
 */
type Thing =
  | { books: readonly [from: number, to: number] }
  | { stack: number; fills: readonly string[] }
  | { vase: number; fill: string }
  | { plant: number }
  | { chest: number; width: number; height: number; fill: string }
  | { picture: number };

const CONTENTS: readonly (readonly (readonly Thing[])[])[] = [
  [
    [{ books: [1, 26] }],
    [{ books: [1, 14] }, { vase: 20.5, fill: "fill-weiss" }],
    [{ books: [1, 27] }],
    [
      {
        stack: 2,
        fills: ["fill-schiefer", "fill-holz-dunkel", "fill-tannengruen"],
      },
      { books: [15, 27] },
    ],
    [{ books: [1, 25] }],
  ],
  [
    [{ picture: 2 }, { books: [13, 27] }],
    [{ books: [1, 27] }],
    [{ books: [1, 16] }, { plant: 21 }],
    [{ books: [1, 27] }],
    [
      { books: [1, 12] },
      { chest: 14, width: 12, height: 9, fill: "fill-holz-hell" },
    ],
  ],
  [
    [{ books: [1, 22] }],
    [
      { chest: 2, width: 11, height: 8, fill: "fill-holz-dunkel" },
      { books: [15, 27] },
    ],
    [{ books: [1, 27] }],
    [{ books: [1, 13] }, { picture: 15 }],
    [{ books: [1, 27] }],
  ],
  [
    [{ plant: 8 }, { books: [15, 27] }],
    [{ books: [1, 26] }],
    [
      { books: [1, 13] },
      { stack: 14.6, fills: ["fill-holz", "fill-linie", "fill-schiefer"] },
    ],
    [{ books: [1, 27] }],
    [{ vase: 7, fill: "fill-tannengruen" }, { books: [13, 27] }],
  ],
];

const roomAbove = (index: number): readonly [number, number] => [
  index === 0 ? TOP + CROWN : SHELVES[index - 1] + BOARD,
  SHELVES[index],
];

/** One column: open shelves with their books, closed doors below. */
function Column({ left, shelf }: { left: number; shelf: number }) {
  const inner = left + BOARD / 2;
  const right = left + WIDTH - BOARD / 2;
  const rows = SHELVES.map((_, index) => roomAbove(index));
  const books = CONTENTS[shelf].flatMap((things, row) => {
    const [top, bottom] = rows[row];
    return things.flatMap((thing, index) =>
      "books" in thing
        ? rowOfBooks(
            inner + thing.books[0],
            inner + thing.books[1],
            bottom,
            bottom - top - 3.4,
            200 + shelf * 31 + row * 7 + index,
          )
        : [],
    );
  });
  return (
    <g>
      <Compartments left={inner} right={right} rows={rows} />
      <Books books={books} />
      {CONTENTS[shelf].map((things, row) => {
        const y = rows[row][1];
        return (
          <g key={y}>
            {things.map((thing) =>
              "stack" in thing ? (
                <Stack
                  key="stack"
                  x={inner + thing.stack}
                  y={y}
                  fills={thing.fills}
                />
              ) : "vase" in thing ? (
                <Vase
                  key="vase"
                  x={inner + thing.vase}
                  y={y}
                  fill={thing.fill}
                />
              ) : "plant" in thing ? (
                <Plant key="plant" x={inner + thing.plant} y={y} />
              ) : "chest" in thing ? (
                <Chest
                  key="chest"
                  x={inner + thing.chest}
                  y={y}
                  width={thing.width}
                  height={thing.height}
                  fill={thing.fill}
                />
              ) : "picture" in thing ? (
                <Picture key="picture" x={inner + thing.picture} y={y} />
              ) : null,
            )}
          </g>
        );
      })}
      {SHELVES.map((y) => (
        <Face
          key={y}
          corners={[
            [inner, y, 0],
            [right, y, 0],
            [right, y + BOARD, 0],
            [inner, y + BOARD, 0],
          ]}
          fill="fill-weiss"
        />
      ))}
      {[left, left + WIDTH].map((x) => (
        <Face
          key={x}
          corners={[
            [x - (x === left ? 0 : BOARD / 2), TOP + CROWN, 0],
            [x + (x === left ? BOARD / 2 : 0), TOP + CROWN, 0],
            [x + (x === left ? BOARD / 2 : 0), PLINTH, 0],
            [x - (x === left ? 0 : BOARD / 2), PLINTH, 0],
          ]}
          fill="fill-weiss"
        />
      ))}
      <BaseDoors left={left} />
    </g>
  );
}

/** Two closed doors at the bottom of a column, with knobs turned in oak. */
function BaseDoors({ left }: { left: number }) {
  const top = SHELVES[4] + BOARD;
  const width = WIDTH / 2 - 0.5;
  return (
    <g>
      <Flat
        points={[
          [left, top, 0],
          [left + WIDTH, top, 0],
          [left + WIDTH, PLINTH, 0],
          [left, PLINTH, 0],
        ]}
        className="fill-schiefer"
      />
      {[left + 0.6, left + WIDTH / 2 + 0.5].map((x) => (
        <Box
          key={x}
          at={[x, top + 0.3, -1.2]}
          size={[width, PLINTH - top - 0.6, 1.2]}
          fill="fill-weiss"
          hide={["side"]}
        />
      ))}
      {[-2.2, 2.2].map((off) => (
        <Screw
          key={off}
          at={[left + WIDTH / 2 + off, top + 4, -2.2]}
          r={1}
          slot={false}
          className="fill-holz"
        />
      ))}
    </g>
  );
}

/** The outside: plinth, crown under the ceiling, the right side. */
function Outside() {
  const plinths = [
    [LEFT, NICHE[0]],
    [NICHE[1], RIGHT],
  ] as const;
  return (
    <g>
      {plinths.map(([x0, x1]) => (
        <g key={x0}>
          <Box
            at={[x0, PLINTH, 1]}
            size={[x1 - x0, FLOOR_Y - PLINTH, WALL - 1]}
            fill="fill-weiss"
            hide={x0 === LEFT ? ["top", "side"] : ["top"]}
          />
          <Flat
            points={[
              [x0, PLINTH, 1],
              [x1, PLINTH, 1],
              [x1, PLINTH + 2.6, 1],
              [x0, PLINTH + 2.6, 1],
            ]}
            className={paint("occlusion")}
          />
        </g>
      ))}
      <Face
        corners={[
          [RIGHT, TOP - DY, 0],
          [RIGHT, TOP, WALL],
          [RIGHT, PLINTH, WALL],
          [RIGHT, PLINTH, 0],
        ]}
        fill="fill-weiss"
        facing="side"
      />
      <Face
        corners={[
          [LEFT - 0.8, TOP - DY, -1],
          [RIGHT + 0.8, TOP - DY, -1],
          [RIGHT + 0.8, TOP + CROWN, -1],
          [LEFT - 0.8, TOP + CROWN, -1],
        ]}
        fill="fill-weiss"
      />
      <Line
        points={[
          [LEFT - 0.8, TOP + CROWN - 1.6, -1],
          [RIGHT + 0.8, TOP + CROWN - 1.6, -1],
        ]}
        className="stroke-graphit/20"
      />
    </g>
  );
}

/** The compartment over the door, as wide as the niche. */
function OverDoor() {
  const left = NICHE[0] + BOARD / 2;
  const right = NICHE[1] - BOARD / 2;
  const row = [TOP + CROWN, LINTEL] as const;
  const room = row[1] - row[0] - 3.4;
  return (
    <g>
      <Compartments left={left} right={right} rows={[row]} />
      <Books
        books={[
          ...rowOfBooks(left + 1, left + 17, LINTEL, room, 411),
          ...rowOfBooks(left + 27, right - 2, LINTEL, room, 423),
        ]}
      />
      <Stack
        x={left + 16.6}
        y={LINTEL}
        fills={["fill-tannengruen", "fill-linie", "fill-holz-dunkel"]}
      />
      {[NICHE[0], right].map((x) => (
        <Face
          key={x}
          corners={[
            [x, TOP + CROWN, 0],
            [x + BOARD / 2, TOP + CROWN, 0],
            [x + BOARD / 2, LINTEL, 0],
            [x, LINTEL, 0],
          ]}
          fill="fill-weiss"
        />
      ))}
      <Face
        corners={[
          [NICHE[0], LINTEL, 0],
          [NICHE[1], LINTEL, 0],
          [NICHE[1], LINTEL + 2, 0],
          [NICHE[0], LINTEL + 2, 0],
        ]}
        fill="fill-weiss"
      />
    </g>
  );
}

/**
 * The niche with the door: the side of the left block, the oak door with
 * its walnut casing in the wall, two panels, a lever of steel.
 */
function Door() {
  const [left, right] = NICHE;
  const top = LINTEL + 2;
  const z = WALL - 0.4;
  // The door in the wall, cut where the right block stands before it.
  const l = left + 4;
  const edge = right - z * DEPTH_X;
  const panel = [l + 7, l + 31] as const;
  const leafTop = top + 2;
  return (
    <g>
      <Flat points={rect(left, top, edge, FLOOR_Y, z)} className="fill-moos" />
      <Face
        corners={rect(left + 0.6, top - 4, l, FLOOR_Y, z)}
        fill="fill-holz-dunkel"
        grain="ad"
        seed={60}
      />
      <Face
        corners={rect(l, top - 4, edge, FLOOR_Y, z)}
        fill="fill-holz"
        grain="ad"
        knots={2}
        seed={63}
      />
      {[
        [leafTop + 8, leafTop + 43],
        [leafTop + 50, FLOOR_Y - 9],
      ].map(([y0, y1], index) => (
        <g key={y0}>
          <Flat
            points={rect(panel[0], y0, panel[1], y1, z)}
            className="fill-holz stroke-graphit/30"
          />
          <Flat
            points={[
              [panel[0], y0, z],
              [panel[1], y0, z],
              [panel[1] - 3, y0 + 3, z],
              [panel[0] + 3, y0 + 3, z],
            ]}
            className="fill-weiss/25"
          />
          <Flat
            points={[
              [panel[1], y0, z],
              [panel[1], y1, z],
              [panel[1] - 3, y1 - 3, z],
              [panel[1] - 3, y0 + 3, z],
            ]}
            className={paint("side")}
          />
          <Flat
            points={[
              [panel[0], y1, z],
              [panel[0] + 3, y1 - 3, z],
              [panel[1] - 3, y1 - 3, z],
              [panel[1], y1, z],
            ]}
            className="fill-graphit/20"
          />
          <Face
            corners={rect(panel[0] + 3, y0 + 3, panel[1] - 3, y1 - 3, z)}
            fill="fill-holz"
            grain="ad"
            seed={66 + index * 3}
          />
        </g>
      ))}
      <Flat
        points={rect(left, top - 4, edge, top + 8, z)}
        className={paint("occlusion")}
      />
      <Screw at={[l + 3.4, FLOOR_Y - 50, z - 0.2]} r={1.8} slot={false} />
      <Screw at={[l + 3.4, FLOOR_Y - 42.4, z - 0.2]} r={1.3} slot={false} />
      <Box
        at={[l + 2.8, FLOOR_Y - 50.7, z - 3]}
        size={[9, 1.4, 1.2]}
        fill="fill-schiefer"
        metal
      />
      <Face
        corners={[
          [left, top, 0],
          [left, top - DY, WALL],
          [left, FLOOR_Y, WALL],
          [left, FLOOR_Y, 0],
        ]}
        fill="fill-weiss"
        facing="side"
      />
    </g>
  );
}

/**
 * Bücherwand im Wohnzimmer, in relief: a bookcase in white lacquer from the
 * floor to the ceiling, built round a door in oak in the middle of the
 * wall. Two columns on each side and a shelf over the door, full rows of
 * books in the colors of the palette, between them boxes, vases, plants and
 * small pictures; closed doors with oak knobs along the bottom.
 */
export const buecherwand: Motif = {
  floor: "light-boards",
  size: VIEW,
  maxWidth: 94,
  maxHeight: 90,
  wallLine: WALL_LINE,
  bounds: [FAR_LEFT, ABOVE - 6, FAR_RIGHT + 8, 134],
  Drawing,
};
