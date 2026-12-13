import type { Vec3 } from "./parts";

/*
 * The bar handles of the doors, BRIEF.md "Шкаф: размеры и детали": a round
 * steel bar with rounded ends, held off the door by two posts, as a
 * carpenter fits them (Maxon, session 63: a more detailed wardrobe). The
 * bar catches the window on the right as the rounded box before it did,
 * and with real shadows it casts its own on the door. All of it lies in
 * the box of the part (parts.ts), so its way and the checks of parts
 * passing each other stay as they are.
 */

/** A round piece along `axis`, `length` long all in, round its `centre`. */
export type HandlePiece = {
  axis: "y" | "z";
  radius: number;
  length: number;
  centre: Vec3;
};

/** How far apart the posts are, centre to centre: 256 mm, a usual spacing for a 300 mm bar. */
const POST_SPACING = 0.256;
/** The posts are two thirds as thick as the bar. */
const POST_SHARE = 2 / 3;

/**
 * The pieces of a bar handle in a box of `size` (width × height × depth,
 * its back on the door): the bar across the front as thick as the box is
 * wide, and the posts from the back of the box into the bar.
 */
export function barHandle([width, height, depth]: Vec3): {
  bar: HandlePiece;
  posts: HandlePiece[];
} {
  const radius = width / 2;
  const axisZ = depth / 2 - radius;
  const back = -depth / 2;
  const post = (y: number): HandlePiece => ({
    axis: "z",
    radius: radius * POST_SHARE,
    length: axisZ - back,
    centre: [0, y, (axisZ + back) / 2],
  });
  return {
    bar: { axis: "y", radius, length: height, centre: [0, 0, axisZ] },
    posts: [post(POST_SPACING / 2), post(-POST_SPACING / 2)],
  };
}
