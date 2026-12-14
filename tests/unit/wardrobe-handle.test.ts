import { describe, expect, it } from "vitest";
import { barHandle, type HandlePiece } from "@/components/wardrobe/handle";
import { PARTS } from "@/components/wardrobe/parts";

/*
 * The bar handles of the doors: a round bar on two posts (Maxon, session
 * 63), inside the box of the part, so the checks of its way and of parts
 * passing each other (wardrobe-frame, wardrobe-parts) hold for it too.
 */

const handles = PARTS.filter((part) => part.material === "polished-metal");

/** How far a piece reaches from the centre of the box, along x, y and z. */
function reach({ axis, radius, length, centre }: HandlePiece) {
  const along = axis === "y" ? 1 : 2;
  return [0, 1, 2].map((index) => {
    const half = index === along ? length / 2 : radius;
    return [centre[index] - half, centre[index] + half] as const;
  });
}

describe("barHandle", () => {
  it("is what the two handles of the doors are made of", () => {
    expect(handles.map((part) => part.id)).toEqual([
      "handle-left",
      "handle-right",
    ]);
  });

  for (const part of handles) {
    it(`keeps every piece of ${part.id} inside its box`, () => {
      const { bar, posts } = barHandle(part.size);
      for (const piece of [bar, ...posts]) {
        reach(piece).forEach(([from, to], index) => {
          const half = part.size[index] / 2;
          expect(from).toBeGreaterThanOrEqual(-half - 1e-9);
          expect(to).toBeLessThanOrEqual(half + 1e-9);
        });
      }
    });
  }

  it("has a bar as long as the handle, its front on the front of the box", () => {
    const size = handles[0].size;
    const { bar } = barHandle(size);
    expect(bar.length).toBeCloseTo(size[1], 9);
    expect(bar.radius * 2).toBeCloseTo(size[0], 9);
    expect(bar.centre[2] + bar.radius).toBeCloseTo(size[2] / 2, 9);
  });

  it("holds the bar off the door on two thinner posts, from the door into the bar", () => {
    const size = handles[0].size;
    const { bar, posts } = barHandle(size);
    expect(posts).toHaveLength(2);
    for (const post of posts) {
      expect(post.radius).toBeLessThan(bar.radius);
      const [, , [back, front]] = reach(post);
      expect(back).toBeCloseTo(-size[2] / 2, 9);
      expect(front).toBeCloseTo(bar.centre[2], 9);
    }
    // There is room behind the bar for the fingers' tips: a gap to the door.
    expect(bar.centre[2] - bar.radius).toBeGreaterThan(-size[2] / 2);
    expect(posts[0].centre[1]).toBeCloseTo(-posts[1].centre[1], 9);
  });
});
