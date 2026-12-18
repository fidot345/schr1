import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import * as route from "@/app/visuals/[file]/route";
import { CodeVisual } from "@/components/ui/CodeVisual";
import { TiltVisual } from "@/components/ui/TiltVisual";
import { MOTIFS } from "@/components/visuals";
import { svgMarkup } from "@/lib/svg-markup";
import { THEME_COLORS } from "@/lib/theme-colors";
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
import {
  VISUAL_CACHE,
  VISUALS_PATH,
  visualFile,
  visualFiles,
} from "@/lib/visual-files";
import { VISUAL_MOTIFS, type VisualMotif } from "@/lib/visuals";
import { classesOf, drawingsOf, render } from "./support/render";

const css = readFileSync("src/app/(frontend)/globals.css", "utf8");

/** The color tokens from @theme: the only colors a picture may use. */
const TOKENS = [...css.matchAll(/^\s*--color-([a-z-]+):/gm)].map(
  (match) => match[1],
);

/** Tailwind utilities that take a color, as in bg-linie or from-graphit/15. */
const COLOR_UTILITY =
  /^(?:@[\w-]+:)?(bg|text|border|fill|stroke|stop|from|via|to)-(.+?)(?:\/\d+)?$/;
/** Utilities with these prefixes that are not colors. */
const NOT_A_COLOR = /^(linear-to-[a-z]+|[trblxy]|\d+|none|current)$/;

const RELIEF = Object.keys(MOTIFS) as VisualMotif[];
const FRAME = "aspect-4/3";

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
const idsOf = (markup: string): string[] =>
  [...markup.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
const refsOf = (markup: string): string[] =>
  [...markup.matchAll(/url\(#([^)]+)\)/g)].map((match) => match[1]);

/** The style of a file and what comes after it. */
const partsOf = (svg: string) => {
  const [, style = "", body = ""] =
    svg.match(/<style>([\s\S]*?)<\/style>([\s\S]*)<\/svg>$/) ?? [];
  return { style, body };
};

/** The rule of one class in the style of a file. */
const ruleFor = (style: string, name: string): string | undefined => {
  const selector = `.${name.replace(/[^a-zA-Z0-9_-]/g, "\\$&")}{`;
  const start = style.indexOf(selector);
  return start < 0
    ? undefined
    : style.slice(start + selector.length, style.indexOf("}", start));
};

/** Paths of the source files, with forward slashes. */
const sources = (pattern: RegExp): string[] =>
  [...readdirSync("src", { recursive: true, encoding: "utf8" })]
    .filter((path) => pattern.test(path))
    .map((path) => join("src", path).replaceAll("\\", "/"));

describe("motifs in relief", () => {
  it("draws every motif in relief", () => {
    expect([...RELIEF].sort()).toEqual([...VISUAL_MOTIFS].sort());
  });

  it("tilts only the large picture at the top of a page: cards and the other pictures keep still", () => {
    const usersOf = (component: string): string[] =>
      sources(/\.tsx$/)
        .filter((path) =>
          readFileSync(path, "utf8").includes(
            `from "@/components/ui/${component}"`,
          ),
        )
        .sort();

    expect(usersOf("TiltVisual")).toEqual([
      "src/app/(frontend)/[locale]/dev/ui/DevUiShowcase.tsx",
      "src/components/about/AboutIntro.tsx",
      "src/components/careers/CareersIntro.tsx",
      "src/components/projects/ProjectIntro.tsx",
      "src/components/services/ServiceIntro.tsx",
    ]);
    // Cards: in relief, but still.
    for (const path of [
      "src/components/services/ServiceList.tsx",
      "src/components/projects/ProjectCard.tsx",
    ]) {
      expect(usersOf("CodeVisual"), path).toContain(path);
    }
    // The home page shows photographs, and the stand-in of the 3D scene a
    // frame of the scene itself (session 75): no drawing in code there.
    const home = sources(/\.tsx$/).filter((path) =>
      /^src\/components\/(home|wardrobe)\//.test(path),
    );
    expect(home.length).toBeGreaterThan(8);
    for (const path of home) {
      expect(readFileSync(path, "utf8"), path).not.toMatch(
        /CodeVisual|TiltVisual/,
      );
    }
  });

  it("loads first only the picture at the top of a page, the one that tilts", () => {
    for (const motif of RELIEF) {
      const [top] = drawingsOf(
        render(<TiltVisual motif={motif} frameClassName={FRAME} />),
      );
      const [still] = drawingsOf(
        render(<CodeVisual motif={motif} frameClassName={FRAME} />),
      );
      const [card] = drawingsOf(
        render(<CodeVisual motif={motif} frameClassName={FRAME} decorative />),
      );

      expect(top).toContain('fetchPriority="high"');
      expect(top).not.toContain("loading=");
      for (const tag of [still, card]) {
        expect(tag).not.toContain("fetchPriority");
        expect(tag).toContain('loading="lazy"');
      }
    }
    // Nothing else asks for priority: TiltVisual is the one place.
    for (const path of sources(/\.tsx$/)) {
      if (
        [
          "src/components/ui/CodeVisual.tsx",
          "src/components/ui/TiltVisual.tsx",
        ].includes(path)
      ) {
        continue;
      }
      expect(readFileSync(path, "utf8"), path).not.toMatch(
        /<(Code|Tilt)Visual\b[^>]*\bpriority\b/,
      );
    }
  });

  it.each(RELIEF)(
    "%s: the page has the room and an img of the file, not the drawing",
    (motif) => {
      const html = render(<TiltVisual motif={motif} frameClassName={FRAME} />);
      const file = visualFile(motif);
      const [drawing] = drawingsOf(html);

      expect(html).not.toContain("<svg");
      expect(drawingsOf(html)).toHaveLength(1);
      expect(drawing).toContain(`src="${file.href}"`);
      // Its size for the layout before the file is there, though the
      // frame sets it anyway.
      expect(drawing).toContain(`width="${file.width}"`);
      expect(drawing).toContain(`height="${file.height}"`);
      // A few hundred bytes instead of the drawing.
      expect(html.length).toBeLessThan(2_000);
    },
  );

  it.each(RELIEF)(
    "%s: the room takes its colors from the tokens and its styles carry geometry only",
    (motif) => {
      const html = render(<CodeVisual motif={motif} frameClassName={FRAME} />);

      expect(html).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|oklch\(/i);
      expect(classesOf(html).filter((name) => name.includes("["))).toEqual([]);
      const colors = classesOf(html)
        .map((name) => name.match(COLOR_UTILITY)?.[2])
        .filter((name): name is string => !!name && !NOT_A_COLOR.test(name));
      expect(colors.length).toBeGreaterThan(0);
      for (const color of colors) {
        expect([...TOKENS, "transparent"]).toContain(color);
      }

      for (const [, style] of html.matchAll(/style="([^"]*)"/g)) {
        for (const rule of style.split(";").filter(Boolean)) {
          const [name] = rule.split(/:(.*)/s).map((part) => part.trim());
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
    "%s: in a room with a floor that reads on Papier, the drawing nearer than the wall",
    (motif) => {
      const html = render(<CodeVisual motif={motif} frameClassName={FRAME} />);
      const classes = classesOf(html);

      expect(classes).toEqual(
        expect.arrayContaining([
          "relief-frame",
          "relief-scene",
          "relief-near",
          "relief-vignette",
        ]),
      );
      expect(classes).not.toContain("bg-papier");
      const floor = [...html.matchAll(/<div class="([^"]*)" style="([^"]*)"/g)]
        .filter(([, , style]) => /bottom:-10%/.test(style))
        .map(([, names]) => names.split(" "));
      expect(floor).toHaveLength(1);
      expect(floor[0]).toContain("border-feldrand");
      expect(floor[0].some((name) => /^bg-(linie|holz)/.test(name))).toBe(true);
      // The img sits in the drawing's place, nearer than the wall.
      expect(html).toMatch(/class="relief-near[^"]*"[^>]*><img /);
    },
  );

  it("places the file over the drawing's size, with what reaches past it", () => {
    const html = render(<CodeVisual motif="ausbau" frameClassName={FRAME} />);
    const [drawing] = drawingsOf(html);
    const {
      size: [width, height],
      bounds: [left, top, right, bottom],
    } = MOTIFS.ausbau;
    const share = (part: number, whole: number) =>
      `${Math.round((part / whole) * 10000) / 100}%`;

    expect(drawing).toContain(
      `style="left:${share(left, width)};top:${share(top, height)};width:${share(right - left, width)};height:${share(bottom - top, height)}"`,
    );
    // Preflight keeps an img within its box; this one is larger.
    expect(classesOf(drawing)).toContain("max-w-none");
  });
});

describe("files of the drawings", () => {
  it("has one file per motif, named by the motif and the hash of its content", () => {
    const files = visualFiles();

    expect(files.map(({ name }) => name.split(".")[0])).toEqual([
      ...VISUAL_MOTIFS,
    ]);
    for (const file of files) {
      const hash = createHash("sha256")
        .update(file.svg)
        .digest("hex")
        .slice(0, 10);
      expect(file.name).toMatch(/^[a-z]+\.[0-9a-f]{10}\.svg$/);
      expect(file.name).toContain(`.${hash}.`);
      expect(file.href).toBe(`${VISUALS_PATH}/${file.name}`);
      // The same code gives the same file.
      expect(visualFile(file.name.split(".")[0] as VisualMotif)).toBe(file);
    }
    expect(VISUALS_PATH).toBe("/visuals");
  });

  it.each(RELIEF)(
    "%s: an SVG document of the drawing, as large as what it shows",
    (motif) => {
      const { svg, width, height } = visualFile(motif);
      const [left, top, right, bottom] = MOTIFS[motif].bounds;

      expect(svg).toMatch(
        new RegExp(
          `^<svg xmlns="http://www\\.w3\\.org/2000/svg" viewBox="${left} ${top} ${width} ${height}" width="${width}" height="${height}" stroke-width="0\\.6"><style>`,
        ),
      );
      expect(width).toBe(right - left);
      expect(height).toBe(bottom - top);
      expect(svg.endsWith("</svg>")).toBe(true);
      // The bounds take in at least the drawing's own size.
      const [w, h] = MOTIFS[motif].size;
      expect(right - left).toBeGreaterThanOrEqual(w * 0.9);
      expect(bottom - top).toBeGreaterThanOrEqual(h * 0.9);
    },
  );

  it.each(RELIEF)(
    "%s: colors only from the tokens, written as their values",
    (motif) => {
      const { svg } = visualFile(motif);
      const { style, body } = partsOf(svg);
      const values = Object.values(THEME_COLORS) as string[];

      expect(svg).not.toMatch(/rgba?\(|hsla?\(|oklch\(|color-mix|var\(/i);
      // Colors only in the style: no fill or stroke attribute of its own.
      expect(body).not.toMatch(/\b(fill|stroke|stop-color|color)="/);
      expect(body).not.toMatch(/#[0-9a-f]{3,8}\b/i);
      const colors = [...style.matchAll(/#([0-9a-f]+)\b/gi)].map(
        (match) => match[1],
      );
      expect(colors.length).toBeGreaterThan(0);
      for (const hex of colors) {
        // A token, and with /45 the opacity as two more digits.
        expect([6, 8]).toContain(hex.length);
        expect(values).toContain(`#${hex.slice(0, 6)}`);
      }

      // Each class has the value of its token: fill-holz/45 is holz at 45%.
      for (const name of classesOf(body)) {
        const match = name.match(/^(fill|stroke|stop)-([a-z-]+?)(?:\/(\d+))?$/);
        if (!match || match[2] === "none") continue;
        const [, kind, token, opacity] = match;
        expect(TOKENS, name).toContain(token);
        const alpha =
          opacity === undefined
            ? ""
            : Math.round((Number(opacity) / 100) * 255)
                .toString(16)
                .padStart(2, "0");
        expect(ruleFor(style, name), name).toBe(
          `${kind === "stop" ? "stop-color" : kind}:${THEME_COLORS[token as keyof typeof THEME_COLORS]}${alpha}`,
        );
      }
      // The wood tones carry the drawing.
      expect(classesOf(body)).toEqual(
        expect.arrayContaining(["fill-holz", "fill-holz-dunkel"]),
      );
    },
  );

  it.each(RELIEF)(
    "%s: every class has its style, nothing else is in the file",
    (motif) => {
      const { style, body } = partsOf(visualFile(motif).svg);

      for (const name of new Set(classesOf(body))) {
        if (name === "relief-ribbon") continue;
        if (name === "@max-xs:hidden") {
          expect(style).toMatch(
            /@media \(width &lt; \d+px\)\{\.\\@max-xs\\:hidden\{display:none\}\}/,
          );
          continue;
        }
        expect(ruleFor(style, name), name).toBeDefined();
      }
      for (const name of PAINTS.filter((paint) =>
        classesOf(body).includes(`paint-${paint}`),
      )) {
        expect(ruleFor(style, `paint-${name}`)).toBe(`fill:url(#${name})`);
      }
    },
  );

  it.each(RELIEF)(
    "%s: no image files, no links, nothing from other domains",
    (motif) => {
      const { svg } = visualFile(motif);
      const inside = svg.replace(' xmlns="http://www.w3.org/2000/svg"', "");

      expect(inside).not.toMatch(
        /<(img|image|picture|source|use|script|link|iframe|foreignObject|filter|pattern|mask|clipPath|a)\b/i,
      );
      expect(inside).not.toMatch(/\b(src|srcset|href|xlink:href)=/i);
      expect(inside).not.toMatch(/https?:|\/\/|@import/i);
      // url() only points into the same drawing, ids only name gradients.
      expect(inside.replace(/url\(#[\w-]+\)/g, "")).not.toMatch(/url\(/i);
      for (const [tag] of inside.matchAll(/<[a-zA-Z]+\b[^>]*\bid="[^"]*"/g)) {
        expect(tag).toMatch(/^<(linearGradient|radialGradient)\b/);
      }
    },
  );

  it.each(RELIEF)(
    "%s: soft light from the gradients of the paints, each defined once",
    (motif) => {
      const { svg } = visualFile(motif);
      const ids = idsOf(svg);

      expect([...ids].sort()).toEqual([...PAINTS].sort());
      for (const ref of refsOf(svg)) {
        expect(ids).toContain(ref);
      }
      // A gradient is made of token colors at some opacity, nothing else.
      for (const [stop] of svg.matchAll(/<stop\b[^>]*>/g)) {
        expect(stop).toMatch(/class="stop-[a-z-]+"/);
        expect(stop).toMatch(/stop-opacity="(0|1|0?\.\d+)"/);
      }
    },
  );

  it.each(RELIEF)(
    "%s: every outline is one width in CSS pixels; only grain and shavings set their own",
    (motif) => {
      const { svg } = visualFile(motif);
      const { style, body } = partsOf(svg);

      expect(
        style.startsWith(
          ":where(path,polygon,line,circle):not(.relief-ribbon){vector-effect:non-scaling-stroke;stroke-linecap:round;stroke-linejoin:round}",
        ),
      ).toBe(true);
      expect(body).not.toContain("vector-effect");
      for (const [tag] of body.matchAll(
        /<[a-z]+\b[^>]*stroke-width="[^"]*"[^>]*>/g,
      )) {
        expect(
          /stroke-width="0\.5"/.test(tag) || tag.includes("relief-ribbon"),
          tag,
        ).toBe(true);
      }
    },
  );

  it.each(RELIEF)(
    "%s: stays within its budget: at most 100 kB, 16 kB gzipped",
    (motif) => {
      const { svg } = visualFile(motif);

      expect(svg.length).toBeLessThanOrEqual(100_000);
      expect(gzipSync(svg).length).toBeLessThanOrEqual(16_000);
    },
  );

  it.each(RELIEF)(
    "%s: in relief, with lit tops, darker sides and shadows",
    (motif) => {
      const classes = classesOf(visualFile(motif).svg);

      expect(classes).toEqual(
        expect.arrayContaining([
          "paint-front",
          "paint-top",
          "paint-side",
          "paint-contact",
          "paint-cast",
          "paint-occlusion",
          "stroke-weiss/45",
        ]),
      );
      expect(visualFile(motif).svg).toMatch(/<polygon points="[^"]+"/);
    },
  );

  it("hides the smallest details of a drawing in a small frame", () => {
    for (const motif of ["werkbank", "schrank"] as const) {
      const { style, body } = partsOf(visualFile(motif).svg);
      const width = Number(style.match(/@media \(width &lt; (\d+)px\)/)?.[1]);
      const {
        size: [w],
        bounds: [left, , right],
        maxWidth,
      } = MOTIFS[motif];

      expect(body).toContain("@max-xs:hidden");
      // About as wide as the file is in a card of 20rem.
      expect(width).toBeGreaterThan(0);
      expect(width).toBeLessThanOrEqual(
        Math.round(((maxWidth / 100) * 320 * (right - left)) / w),
      );
    }
  });

  it("shows the details of the trade: woods, knots, end grain, steel", () => {
    const count = (svg: string, name: string) =>
      classesOf(svg).filter((c) => c === name).length;
    const bench = visualFile("werkbank").svg;
    const wardrobe = visualFile("schrank").svg;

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
    const count = (svg: string, name: string) =>
      classesOf(svg).filter((c) => c === name).length;
    const kitchen = visualFile("kueche").svg;
    const door = visualFile("tuer").svg;
    const room = visualFile("ausbau").svg;

    // Kitchen: a lamp under each of the two shelves lights the wall, the
    // sink, tap, knife and oven are steel, the floor is tiled.
    expect(count(kitchen, "paint-glow")).toBe(2);
    expect(count(kitchen, "paint-metal")).toBeGreaterThanOrEqual(10);
    expect(count(kitchen, "paint-sheen")).toBeGreaterThanOrEqual(3);
    expect(
      classesOf(render(<CodeVisual motif="kueche" frameClassName={FRAME} />)),
    ).toContain("floor-tiles");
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

  it("shows each of the four projects by what its text tells", () => {
    const count = (svg: string, name: string) =>
      classesOf(svg).filter((c) => c === name).length;
    const eaves = visualFile("dachschraege").svg;
    const hallway = visualFile("garderobe").svg;
    const bathroom = visualFile("badmoebel").svg;
    const books = visualFile("buecherwand").svg;

    // Under the eaves: white lacquer, the knobs turned in oak (two on each
    // of five drawers, three on the doors, one on the table), clothes.
    expect(count(eaves, "fill-weiss")).toBeGreaterThanOrEqual(20);
    expect(count(eaves, "paint-sheen")).toBeGreaterThanOrEqual(14);
    expect(classesOf(eaves)).toContain("fill-tannengruen");

    // Hallway: oak above all, hooks of black steel, the mitred casing.
    expect(count(hallway, "fill-holz")).toBeGreaterThanOrEqual(40);
    expect(count(hallway, "fill-graphit")).toBeGreaterThanOrEqual(15);
    expect(count(hallway, "paint-metal")).toBeGreaterThanOrEqual(5);

    // Bathroom: walnut, a tap of steel, the joints of the tiles in one
    // line, four dovetails in the side of the open drawer, a tiled floor.
    expect(classesOf(bathroom)).toContain("stroke-graphit/30");
    expect(count(bathroom, "paint-metal")).toBeGreaterThanOrEqual(6);
    expect(count(bathroom, "stroke-linie")).toBe(1);
    expect(count(bathroom, "fill-holz-dunkel/70")).toBe(4);
    expect(
      classesOf(
        render(<CodeVisual motif="badmoebel" frameClassName={FRAME} />),
      ),
    ).toContain("floor-tiles");

    // Bookcase: full rows, every spine a closed outline in a shared path.
    const spines = [...books.matchAll(/ d="([^"]*)"/g)].flatMap(([, d]) => [
      ...d.matchAll(/M[\d.-]+ [\d.-]+h[\d.]+v-[\d.]+h-[\d.]+z/g),
    ]);
    expect(spines.length).toBeGreaterThanOrEqual(120);
  });

  it.each(["dachschraege", "badmoebel", "buecherwand"] as const)(
    "%s: roof, tiles and ceiling reach past the widest frame of the site",
    (motif) => {
      const {
        size: [width, height],
        bounds: [left, , right],
        maxHeight,
        center = 50,
      } = MOTIFS[motif];
      // A small project on the home page below md: 735 x 210 px.
      const shown = ((735 / 210) * 100 * height) / maxHeight;

      expect(left).toBeLessThan(width / 2 - (shown * center) / 100);
      expect(right).toBeGreaterThan(width / 2 + (shown * (100 - center)) / 100);
    },
  );

  it("keeps the keys of repeated parts apart: none missing, no two alike", () => {
    // Two alike would stop svgMarkup (below); a missing one React reports.
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    for (const motif of RELIEF) {
      render(createElement(MOTIFS[motif].Drawing));
    }
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });
});

describe("the route of the files", () => {
  it("is built ahead for every file and knows no other", () => {
    expect(route.dynamic).toBe("force-static");
    expect(route.dynamicParams).toBe(false);
    expect(route.generateStaticParams()).toEqual(
      visualFiles().map(({ name }) => ({ file: name })),
    );
  });

  it.each(RELIEF)(
    "%s: serves the file as SVG, cached for good",
    async (motif) => {
      const file = visualFile(motif);
      const response = await route.GET(
        new Request(`http://localhost${file.href}`),
        {
          params: Promise.resolve({ file: file.name }),
        },
      );

      expect(response.status).toBe(200);
      expect(response.headers.get("Content-Type")).toBe(
        "image/svg+xml; charset=utf-8",
      );
      expect(response.headers.get("Cache-Control")).toBe(VISUAL_CACHE);
      expect(VISUAL_CACHE).toBe("public, max-age=31536000, immutable");
      expect(await response.text()).toBe(file.svg);
    },
  );

  it("answers 404 for a name it does not know", async () => {
    const response = await route.GET(new Request("http://localhost/x"), {
      params: Promise.resolve({ file: "werkbank.0000000000.svg" }),
    });
    expect(response.status).toBe(404);
  });
});

/** A part of a drawing as the motifs write them: a function component. */
const Part = ({ label }: { label: string }) => (
  <text className="fill-holz">{label}</text>
);

describe("svgMarkup", () => {
  it("writes elements and attributes as SVG, text escaped", () => {
    expect(
      svgMarkup(
        <>
          <g strokeWidth={0.5} fillRule="evenodd">
            <path d="M0 0" className="fill-none stroke-graphit/30" />
            {false}
            {null}
            {[1, 2].map((n) => (
              <circle key={n} r={n} />
            ))}
          </g>
          <Part label={'a < b & "c"'} />
          <svg viewBox="0 0 1 1" />
        </>,
      ),
    ).toBe(
      '<g stroke-width="0.5" fill-rule="evenodd"><path d="M0 0" class="fill-none stroke-graphit/30"/><circle r="1"/><circle r="2"/></g><text class="fill-holz">a &lt; b &amp; &quot;c&quot;</text><svg viewBox="0 0 1 1"/>',
    );
  });

  it("refuses what is not an attribute, and two siblings with one key", () => {
    expect(() => svgMarkup(<g style={{ fill: "red" }} />)).toThrow();
    expect(() =>
      svgMarkup(
        <g>
          {[1, 1].map((n, index) => (
            <circle key={n} r={index} />
          ))}
        </g>,
      ),
    ).toThrow(/share a key/);
  });
});

describe("relief patterns and motion in globals.css", () => {
  it("leaves the paints and lines of the drawings to their files", () => {
    for (const name of [
      "relief-lines",
      "stop-*",
      ...PAINTS.map((p) => `paint-${p}`),
    ]) {
      expect(utility(name), name).toBe("");
    }
    // Tailwind does not read the drawings: their class names are not CSS
    // of the pages.
    expect(css).toContain('@source not "../../components/visuals";');
    // No SVG filter, blur or shadow in relief: they are slow to draw and a
    // tilt would redraw them.
    for (const name of ["relief-vignette", "relief-scene", "relief-near"]) {
      expect(utility(name)).not.toMatch(/filter|blur|shadow/);
    }
  });

  it.each([
    "relief-frame",
    "relief-scene",
    "relief-near",
    "relief-vignette",
    "floor-joints",
    "floor-tiles",
    "floor-boards",
  ])("%s takes its colors from the tokens and nothing from outside", (name) => {
    const body = utility(name);

    expect(body).not.toBe("");
    expect(body).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|url\(/i);
    for (const [, color] of body.matchAll(/var\(--color-([a-z-]+)\)/g)) {
      expect(TOKENS).toContain(color);
    }
  });

  it("names sRGB in every repeating gradient, for Firefox", () => {
    // Firefox 162 draws a repeating gradient the wrong way round when its
    // stops are blended in Oklab, the default for colors from color-mix:
    // the floor came out in the color of its joints (session 72).
    const repeating = [
      ...css.matchAll(/repeating-[a-z]+-gradient\(\s*([^,]*),/g),
    ];

    // The three floors of the drawings, and the marks of the scene's scale.
    expect(repeating).toHaveLength(5);
    for (const [, first] of repeating) {
      expect(first.trim()).toMatch(/ in srgb$/);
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

describe("server code", () => {
  it("draws on the server: the motifs and the room have no JavaScript of their own", () => {
    for (const path of [
      ...readdirSync("src/components/visuals").map(
        (name) => `src/components/visuals/${name}`,
      ),
      "src/components/ui/ReliefRoom.tsx",
      "src/components/ui/CodeVisual.tsx",
      "src/lib/visual-files.ts",
      "src/lib/svg-markup.ts",
    ]) {
      const source = readFileSync(path, "utf8");
      expect(source, path).not.toMatch(/["']use client["']/);
      expect(source, path).not.toMatch(/\buse(State|Effect|Ref|Id)\b/);
    }
    // Only the tilt is a client component.
    expect(readFileSync("src/components/ui/TiltFrame.tsx", "utf8")).toMatch(
      /^"use client";/,
    );
  });

  it("builds the files only on the server: in CodeVisual and the route", () => {
    const importers = sources(/\.tsx?$/)
      .filter((path) =>
        readFileSync(path, "utf8").includes('from "@/lib/visual-files"'),
      )
      .sort();

    expect(importers).toEqual([
      "src/app/visuals/[file]/route.ts",
      "src/components/ui/CodeVisual.tsx",
    ]);
  });

  it("brings the tilt only where a picture tilts: TiltFrame is imported by TiltVisual alone", () => {
    // Turbopack puts every client component a page's server code imports
    // into the page's JavaScript, rendered or not. So CodeVisual, which
    // almost every page uses, must not import TiltFrame.
    const importers = sources(/\.tsx?$/).filter((path) =>
      /from "@\/components\/ui\/TiltFrame"|from "\.\/TiltFrame"/.test(
        readFileSync(path, "utf8"),
      ),
    );
    expect(importers).toEqual(["src/components/ui/TiltVisual.tsx"]);
    expect(
      readFileSync("src/components/ui/CodeVisual.tsx", "utf8"),
    ).not.toMatch(/TiltFrame"/);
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
