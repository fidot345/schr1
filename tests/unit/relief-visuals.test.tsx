import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { describe, expect, it, vi } from "vitest";
import { CodeVisual } from "@/components/ui/CodeVisual";
import { TiltVisual } from "@/components/ui/TiltVisual";
import { RELIEF_MOTIFS } from "@/components/visuals/relief";
import {
  bindTilt,
  MAX_TILT,
  TILT_QUERY,
  TILT_X,
  TILT_Y,
  type TiltMedia,
  type TiltTarget,
  tiltAt,
} from "@/lib/tilt";
import { VISUAL_MOTIFS, type VisualMotif } from "@/lib/visuals";
import de from "../../messages/de.json";
import en from "../../messages/en.json";
import { classesOf, render } from "./support/render";

const css = readFileSync("src/app/(frontend)/globals.css", "utf8");

/** The color tokens from @theme: the only colors a drawing may use. */
const TOKENS = [...css.matchAll(/^\s*--color-([a-z-]+):/gm)].map(
  (match) => match[1],
);

/** Tailwind utilities that take a color, as in fill-holz or stroke-graphit/30. */
const COLOR_UTILITY =
  /^(?:@[\w-]+:)?(bg|text|border|fill|stroke|stop|from|via|to)-(.+?)(?:\/\d+)?$/;
/** Utilities with these prefixes that are not colors. */
const NOT_A_COLOR = /^(linear-to-[a-z]+|[trblxy]|\d+|none|current)$/;

const RELIEF = Object.keys(RELIEF_MOTIFS) as VisualMotif[];
const FRAME = "aspect-4/3";

/** The opening tag of the outermost element. */
const rootTag = (html: string): string => html.match(/^<[^>]+>/)?.[0] ?? "";

/** The body of an @utility block in globals.css. */
const utility = (name: string): string =>
  css.match(
    new RegExp(`@utility ${name.replace("*", "\\*")} \\{([\\s\\S]*?)\\n\\}`),
  )?.[1] ?? "";

/** The light and shadow gradients of a drawing in relief (solid.tsx). */
const PAINTS = [
  "front",
  "top",
  "side",
  "metal",
  "contact",
  "cast",
  "occlusion",
  "sheen",
  "dust",
  "glow",
] as const;

/** Every id in the markup, and every url(#…) that points at one. */
const idsOf = (html: string): string[] =>
  [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
const refsOf = (html: string): string[] =>
  [...html.matchAll(/url\(#([^)]+)\)/g)].map((match) => match[1]);

describe("motifs in relief", () => {
  it("draws every motif in relief", () => {
    expect([...RELIEF].sort()).toEqual([...VISUAL_MOTIFS].sort());
  });

  it.each([
    ["de", de],
    ["en", en],
  ] as const)(
    "a picture that stands alone keeps its role and caption, still or tilting, in %s",
    (locale, messages) => {
      for (const html of RELIEF.flatMap((motif) => [
        render(<TiltVisual motif={motif} frameClassName={FRAME} />, locale),
        render(
          <CodeVisual motif={motif} frameClassName={FRAME} relief />,
          locale,
        ),
      ])) {
        const motif = RELIEF.find((key) =>
          html.includes(`aria-label="${messages.Visuals[key]}"`),
        );
        expect(motif).toBeDefined();
        if (!motif) continue;
        const root = rootTag(html);

        expect(root).toContain('role="img"');
        expect(root).toContain(`aria-label="${messages.Visuals[motif]}"`);
        expect(root).not.toContain("aria-hidden");
        expect(root).not.toContain("tabindex");
        expect(classesOf(root)).toEqual(
          expect.arrayContaining([
            "visual-frame",
            "relief-frame",
            "aspect-4/3",
          ]),
        );
        expect(html).toContain('class="relief-scene');
        expect(html.split('role="img"')).toHaveLength(2);
        expect(html.split("aria-label=")).toHaveLength(2);
      }
    },
  );

  it.each(RELIEF)("%s: decorative in a card, without a caption", (motif) => {
    const html = render(
      <CodeVisual motif={motif} frameClassName={FRAME} decorative relief />,
    );

    expect(rootTag(html)).toContain('aria-hidden="true"');
    expect(classesOf(rootTag(html))).toContain("relief-frame");
    expect(html).not.toContain('role="img"');
    expect(html).not.toContain("aria-label");
  });

  it("stays flat unless asked: the pages keep the flat drawings for now", () => {
    for (const motif of VISUAL_MOTIFS) {
      const html = render(<CodeVisual motif={motif} frameClassName={FRAME} />);
      expect(html).not.toContain("relief-");
    }
  });

  it.each(RELIEF)(
    "%s: colors only from the tokens, inline styles only for geometry",
    (motif) => {
      const html = render(
        <CodeVisual motif={motif} frameClassName={FRAME} relief />,
      );

      expect(html).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|oklch\(/i);
      expect(html).not.toMatch(/\b(fill|stroke|color)="(?!none)/);
      expect(classesOf(html).filter((name) => name.includes("["))).toEqual([]);

      const colors = classesOf(html)
        .map((name) => name.match(COLOR_UTILITY)?.[2])
        .filter((name): name is string => !!name && !NOT_A_COLOR.test(name));
      expect(colors.length).toBeGreaterThan(0);
      for (const color of colors) {
        expect([...TOKENS, "transparent"]).toContain(color);
      }
      // The wood tones carry the drawing.
      expect(colors).toEqual(expect.arrayContaining(["holz", "holz-dunkel"]));

      // Inline styles carry geometry, and on the svg the custom
      // properties that point the faces to its own gradients.
      for (const [, style] of html.matchAll(/style="([^"]*)"/g)) {
        for (const rule of style.split(";").filter(Boolean)) {
          const [name, value] = rule.split(/:(.*)/s).map((part) => part.trim());
          if (name.startsWith("--relief-")) {
            expect(PAINTS).toContain(name.slice("--relief-".length));
            expect(value).toMatch(/^url\(#[\w-]+\)$/);
            continue;
          }
          expect([
            "left",
            "top",
            "bottom",
            "width",
            "height",
            "aspect-ratio",
          ]).toContain(name);
        }
      }
    },
  );

  it.each(RELIEF)(
    "%s: no image files, no links, nothing from other domains",
    (motif) => {
      const html = render(
        <CodeVisual motif={motif} frameClassName={FRAME} relief />,
      );

      expect(html).not.toMatch(
        /<(img|image|picture|source|use|script|style|link|iframe|foreignObject|filter|pattern|mask|clipPath)\b/i,
      );
      expect(html).not.toMatch(/\b(src|srcset|href|xlink:href)=/i);
      expect(html).not.toMatch(/https?:|\/\//i);
      // url() only points into the same drawing, ids only name gradients.
      expect(html.replace(/url\(#[\w-]+\)/g, "")).not.toMatch(/url\(/i);
      for (const [tag] of html.matchAll(/<[a-zA-Z]+\b[^>]*\bid="[^"]*"/g)) {
        expect(tag).toMatch(/^<(linearGradient|radialGradient)\b/);
      }
    },
  );

  it.each(RELIEF)(
    "%s: soft light from gradients of its own, and no two drawings share one",
    (motif) => {
      const once = render(
        <CodeVisual motif={motif} frameClassName={FRAME} relief />,
      );
      const twice = render(
        <>
          <CodeVisual motif={motif} frameClassName={FRAME} relief />
          <TiltVisual motif={motif} frameClassName={FRAME} />
        </>,
      );

      expect(idsOf(once)).toHaveLength(PAINTS.length);
      const ids = idsOf(twice);
      expect(ids).toHaveLength(PAINTS.length * 2);
      expect(new Set(ids).size).toBe(ids.length);
      for (const ref of refsOf(twice)) {
        expect(ids).toContain(ref);
      }
      // Each paint the faces use is defined in their drawing.
      for (const name of classesOf(once).filter((c) =>
        c.startsWith("paint-"),
      )) {
        expect(PAINTS).toContain(name.slice("paint-".length));
      }
      // A gradient is made of token colors at some opacity, nothing else.
      for (const [stop] of once.matchAll(/<stop\b[^>]*>/g)) {
        expect(stop).toMatch(/class="stop-[a-z-]+"/);
        expect(stop).toMatch(/stop-opacity="(0|1|0?\.\d+)"/);
      }
    },
  );

  it.each(RELIEF)(
    "%s: every outline is one width; only grain and shavings set their own",
    (motif) => {
      const html = render(
        <CodeVisual motif={motif} frameClassName={FRAME} relief />,
      );
      const svg = html.match(/<svg\b[^>]*>/)?.[0] ?? "";

      expect(svg).toMatch(/stroke-width="0\.6"/);
      expect(classesOf(svg)).toContain("relief-lines");
      expect(html).not.toContain("vector-effect");
      for (const [tag] of html.matchAll(
        /<(?!svg)[a-z]+\b[^>]*stroke-width="[^"]*"[^>]*>/g,
      )) {
        // Grain and rings are a little finer; a shaving is a ribbon that
        // grows with the drawing.
        expect(
          /stroke-width="0\.5"/.test(tag) || tag.includes("relief-ribbon"),
          tag,
        ).toBe(true);
      }
    },
  );

  it.each(RELIEF)(
    "%s: stays within its budget: at most 100 kB of markup, 16 kB gzipped",
    (motif) => {
      const Relief = RELIEF_MOTIFS[motif];
      expect(Relief).toBeDefined();
      if (!Relief) return;
      const html = render(<Relief />);

      expect(html.length).toBeLessThanOrEqual(100_000);
      expect(gzipSync(html).length).toBeLessThanOrEqual(16_000);
    },
  );

  it.each(RELIEF)(
    "%s: every svg is hidden from screen readers and not focusable",
    (motif) => {
      const html = render(
        <CodeVisual motif={motif} frameClassName={FRAME} relief />,
      );
      const svgs = html.match(/<svg\b[^>]*>/g) ?? [];

      expect(svgs.length).toBeGreaterThan(0);
      for (const svg of svgs) {
        expect(svg).toContain('aria-hidden="true"');
        expect(svg).toContain('focusable="false"');
      }
    },
  );

  it.each(RELIEF)(
    "%s: in relief, with lit tops, darker sides, shadows and a floor that reads on Papier",
    (motif) => {
      const html = render(
        <CodeVisual motif={motif} frameClassName={FRAME} relief />,
      );
      const classes = classesOf(html);

      expect(classes).toEqual(
        expect.arrayContaining([
          "relief-near",
          "relief-vignette",
          "paint-front",
          "paint-top",
          "paint-side",
          "paint-contact",
          "paint-cast",
          "paint-occlusion",
          "stroke-weiss/45",
        ]),
      );
      expect(html).toMatch(/<polygon points="[^"]+"/);
      expect(classes).not.toContain("bg-papier");

      const floor = [...html.matchAll(/<div class="([^"]*)" style="([^"]*)"/g)]
        .filter(([, , style]) => /bottom:-10%/.test(style))
        .map(([, names]) => names.split(" "));
      expect(floor).toHaveLength(1);
      expect(floor[0]).toContain("border-feldrand");
      expect(floor[0].some((name) => /^bg-(linie|holz)/.test(name))).toBe(true);
    },
  );

  it("shows the details of the trade: woods, knots, end grain, steel", () => {
    const count = (html: string, name: string) =>
      classesOf(html).filter((c) => c === name).length;
    const bench = render(
      <CodeVisual motif="werkbank" frameClassName={FRAME} relief />,
    );
    const wardrobe = render(
      <CodeVisual motif="schrank" frameClassName={FRAME} relief />,
    );

    // Four woods by their grain: oak, beech, spruce, walnut.
    for (const grain of [
      "stroke-holz-dunkel/45",
      "stroke-holz-dunkel/25",
      "stroke-holz/80",
      "stroke-graphit/30",
    ]) {
      expect(classesOf(bench)).toContain(grain);
    }
    // Knots, end grain darker than the face, screws and rivets with a sheen.
    expect(count(bench, "fill-holz-dunkel/55")).toBeGreaterThanOrEqual(4);
    expect(count(bench, "fill-graphit/15")).toBeGreaterThanOrEqual(10);
    expect(count(bench, "paint-sheen")).toBeGreaterThanOrEqual(8);
    expect(count(bench, "paint-metal")).toBeGreaterThanOrEqual(10);
    // The open door shows its three cup hinges; the handles are steel.
    expect(count(wardrobe, "fill-graphit/70")).toBe(3);
    expect(count(wardrobe, "paint-metal")).toBeGreaterThanOrEqual(6);
  });

  it("shows the kitchen, the door and the room by their details", () => {
    const count = (html: string, name: string) =>
      classesOf(html).filter((c) => c === name).length;
    const kitchen = render(
      <CodeVisual motif="kueche" frameClassName={FRAME} relief />,
    );
    const door = render(
      <CodeVisual motif="tuer" frameClassName={FRAME} relief />,
    );
    const room = render(
      <CodeVisual motif="ausbau" frameClassName={FRAME} relief />,
    );

    // Kitchen: a lamp under each of the two shelves lights the wall, the
    // sink, tap, knife and oven are steel, the floor is tiled.
    expect(count(kitchen, "paint-glow")).toBe(2);
    expect(count(kitchen, "paint-metal")).toBeGreaterThanOrEqual(10);
    expect(count(kitchen, "paint-sheen")).toBeGreaterThanOrEqual(3);
    expect(classesOf(kitchen)).toContain("floor-tiles");
    // Beech fronts and oak worktop and shelves, by their grain.
    for (const grain of ["stroke-holz-dunkel/25", "stroke-holz-dunkel/45"]) {
      expect(classesOf(kitchen)).toContain(grain);
    }

    // Door: four raised panels, each with a bevel on the left in the
    // light; four panes of sun from a window; a steel handle and hinges.
    expect(count(door, "fill-weiss/15")).toBe(4);
    expect(count(door, "fill-weiss/25")).toBe(4);
    expect(count(door, "paint-metal")).toBeGreaterThanOrEqual(6);
    expect(count(door, "paint-sheen")).toBeGreaterThanOrEqual(2);

    // Room: spruce boards with knots, beam heads showing their end grain,
    // the next room through the doorway.
    expect(classesOf(room)).toContain("stroke-holz/80");
    expect(count(room, "fill-holz-dunkel/55")).toBeGreaterThanOrEqual(10);
    expect(count(room, "fill-graphit/15")).toBeGreaterThanOrEqual(9);
    expect(classesOf(room)).toContain("fill-moos");
  });

  it("draws on the server: the motifs have no JavaScript of their own", () => {
    for (const path of readdirSync("src/components/visuals/relief").map(
      (name) => `src/components/visuals/relief/${name}`,
    )) {
      const source = readFileSync(path, "utf8");
      expect(source, path).not.toMatch(/["']use client["']/);
      expect(source, path).not.toMatch(/\buse(State|Effect|Ref)\b/);
    }
    // Only the tilt is a client component.
    expect(readFileSync("src/components/ui/TiltFrame.tsx", "utf8")).toMatch(
      /^"use client";/,
    );
  });

  it("brings the tilt only where a picture tilts: TiltFrame is imported by TiltVisual alone", () => {
    // Turbopack puts every client component a page's server code imports
    // into the page's JavaScript, rendered or not. So CodeVisual, which
    // almost every page uses, must not import TiltFrame.
    const importers = [
      ...readdirSync("src", { recursive: true, encoding: "utf8" }),
    ]
      .filter((path) => /\.tsx?$/.test(path))
      .map((path) => join("src", path))
      .filter((path) =>
        /from "@\/components\/ui\/TiltFrame"|from "\.\/TiltFrame"/.test(
          readFileSync(path, "utf8"),
        ),
      )
      .map((path) => path.replaceAll("\\", "/"));
    expect(importers).toEqual(["src/components/ui/TiltVisual.tsx"]);
    expect(
      readFileSync("src/components/ui/CodeVisual.tsx", "utf8"),
    ).not.toMatch(/TiltFrame"/);
  });
});

describe("relief patterns and motion in globals.css", () => {
  it("colors gradient stops only from the tokens, and paints only from the drawing", () => {
    expect(utility("stop-*")).toMatch(/stop-color: --value\(--color-\*\);/);
    for (const name of PAINTS) {
      expect(utility(`paint-${name}`).trim()).toBe(
        `fill: var(--relief-${name});`,
      );
    }
    // No SVG filter, blur or shadow anywhere in relief: they are slow to
    // draw and a tilt would redraw them.
    for (const name of ["relief-lines", "relief-vignette", "relief-scene"]) {
      expect(utility(name)).not.toMatch(/filter|blur|shadow/);
    }
  });

  it.each([
    "relief-frame",
    "relief-scene",
    "relief-near",
    "relief-lines",
    "relief-vignette",
    "floor-joints",
    "floor-tiles",
    "floor-boards",
    "stop-*",
    ...PAINTS.map((name) => `paint-${name}`),
  ])("%s takes its colors from the tokens and nothing from outside", (name) => {
    const body = utility(name);

    expect(body).not.toBe("");
    expect(body).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|url\(/i);
    for (const [, color] of body.matchAll(/var\(--color-([a-z-]+)\)/g)) {
      expect(TOKENS).toContain(color);
    }
  });

  it("turns the scene only by the tilt, and moves only without reduced motion", () => {
    const scene = utility("relief-scene");

    expect(scene).toMatch(
      /transform: rotateX\(var\(--tilt-x, 0deg\)\) rotateY\(var\(--tilt-y, 0deg\)\);/,
    );
    // The transition sits only inside the no-preference query.
    const [outside, inside] = scene.split(
      "@media (prefers-reduced-motion: no-preference)",
    );
    expect(outside).not.toContain("transition");
    expect(inside).toMatch(/transition: transform (\d+)ms/);
    const duration = Number(inside.match(/transform (\d+)ms/)?.[1]);
    expect(duration).toBeGreaterThanOrEqual(150);
    expect(duration).toBeLessThanOrEqual(300);

    // No animation runs by itself: nothing in relief has keyframes.
    for (const name of ["relief-frame", "relief-scene", "relief-near"]) {
      expect(utility(name)).not.toMatch(/animation|@keyframes/);
    }
    // The safety net for reduced motion is still there.
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?transition-duration: 0\.01ms;/,
    );
  });
});

describe("tilt", () => {
  const box = { left: 100, top: 50, width: 400, height: 200 };

  it("runs only for a mouse that can hover, and never with reduced motion", () => {
    expect(TILT_QUERY).toContain("(hover: hover)");
    expect(TILT_QUERY).toContain("(pointer: fine)");
    expect(TILT_QUERY).toContain("(prefers-reduced-motion: no-preference)");
    expect(TILT_QUERY.split(" and ")).toHaveLength(3);
  });

  it("is a few degrees at most", () => {
    expect(MAX_TILT.x).toBeGreaterThan(0);
    expect(MAX_TILT.y).toBeGreaterThan(0);
    expect(MAX_TILT.x).toBeLessThanOrEqual(5);
    expect(MAX_TILT.y).toBeLessThanOrEqual(5);
  });

  it("is none in the middle and the most at the edges", () => {
    expect(tiltAt(300, 150, box)).toEqual({ x: 0, y: 0 });
    expect(tiltAt(500, 250, box)).toEqual({ x: -MAX_TILT.x, y: MAX_TILT.y });
    expect(tiltAt(100, 50, box)).toEqual({ x: MAX_TILT.x, y: -MAX_TILT.y });
    expect(tiltAt(400, 150, box)).toEqual({ x: 0, y: MAX_TILT.y / 2 });
  });

  it("never goes past the most, and is none for an empty box", () => {
    expect(tiltAt(5000, -5000, box)).toEqual({
      x: MAX_TILT.x,
      y: MAX_TILT.y,
    });
    expect(tiltAt(10, 10, { ...box, width: 0 })).toEqual({ x: 0, y: 0 });
  });

  /** A frame and a media query in memory, with animation frames run by hand. */
  const setup = (matches: boolean) => {
    const styles = new Map<string, string>();
    const frame = Object.assign(new EventTarget(), {
      style: {
        setProperty: (name: string, value: string | null) => {
          styles.set(name, value ?? "");
        },
        removeProperty: (name: string) => {
          styles.delete(name);
          return "";
        },
      },
      getBoundingClientRect: () => DOMRectStub(box),
    });
    const media = Object.assign(new EventTarget(), { matches });
    const queue = new Map<number, () => void>();
    let next = 0;
    const frames = {
      request: (callback: () => void) => {
        next += 1;
        queue.set(next, callback);
        return next;
      },
      cancel: (handle: number) => {
        queue.delete(handle);
      },
    };
    const flush = () => {
      const callbacks = [...queue.values()];
      queue.clear();
      for (const callback of callbacks) callback();
    };
    const add = vi.spyOn(frame, "addEventListener");
    const target: TiltTarget = frame;
    const query: TiltMedia = media;
    const stop = bindTilt(target, query, frames);
    const pointer = (type: string, pointerType: string, x = 500, y = 250) =>
      frame.dispatchEvent(
        Object.assign(new Event(type), { pointerType, clientX: x, clientY: y }),
      );
    const change = (value: boolean) => {
      media.matches = value;
      media.dispatchEvent(new Event("change"));
    };
    return { styles, add, stop, pointer, change, flush, queue, media };
  };

  it("follows the mouse, one update per frame, and comes back to rest", () => {
    const { styles, pointer, flush, queue } = setup(true);

    pointer("pointermove", "mouse", 300, 150);
    pointer("pointermove", "mouse", 500, 250);
    expect(queue.size).toBe(1);
    flush();
    expect(styles.get(TILT_X)).toBe(`${-MAX_TILT.x}deg`);
    expect(styles.get(TILT_Y)).toBe(`${MAX_TILT.y}deg`);

    pointer("pointerleave", "mouse");
    expect(styles.size).toBe(0);
  });

  it("ignores touch and pen", () => {
    const { styles, pointer, flush, queue } = setup(true);

    pointer("pointermove", "touch");
    pointer("pointermove", "pen");
    flush();
    expect(queue.size).toBe(0);
    expect(styles.size).toBe(0);
  });

  it("binds nothing with reduced motion or without a mouse", () => {
    const { styles, add, pointer, flush } = setup(false);

    expect(add).not.toHaveBeenCalled();
    pointer("pointermove", "mouse");
    flush();
    expect(styles.size).toBe(0);
  });

  it("stops at once when reduced motion is switched on, and starts when it is off", () => {
    const { styles, pointer, flush, change } = setup(true);

    pointer("pointermove", "mouse");
    flush();
    expect(styles.size).toBe(2);

    change(false);
    expect(styles.size).toBe(0);
    pointer("pointermove", "mouse");
    flush();
    expect(styles.size).toBe(0);

    change(true);
    pointer("pointermove", "mouse");
    flush();
    expect(styles.size).toBe(2);
  });

  it("cleans up: no listeners, no pending frame, the picture at rest", () => {
    const { styles, pointer, stop, flush, queue, change } = setup(true);

    pointer("pointermove", "mouse");
    stop();
    expect(queue.size).toBe(0);
    flush();
    expect(styles.size).toBe(0);
    change(true);
    pointer("pointermove", "mouse");
    flush();
    expect(styles.size).toBe(0);
  });
});

/** A DOMRect for a box, as getBoundingClientRect gives it. */
function DOMRectStub(box: {
  left: number;
  top: number;
  width: number;
  height: number;
}): DOMRect {
  return {
    ...box,
    x: box.left,
    y: box.top,
    right: box.left + box.width,
    bottom: box.top + box.height,
    toJSON: () => box,
  };
}
