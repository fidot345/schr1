import { createHash } from "node:crypto";
import { createElement, Fragment } from "react";
import { MOTIFS } from "@/components/visuals";
import { LINE, PaintDefs } from "@/components/visuals/solid";
import { svgMarkup } from "./svg-markup";
import { THEME_COLORS, type ThemeColor } from "./theme-colors";
import { VISUAL_MOTIFS, type VisualMotif } from "./visuals";

/*
 * The pictures drawn in code as SVG files of the site, AGENTS.md rule 5:
 * /visuals/<motif>.<hash>.svg, made when the site is built from the same
 * code as before (src/components/visuals/) and served by
 * src/app/visuals/[file]/route.ts. A page shows the file with an img in its
 * frame (CodeVisual), so the drawing is no longer in the HTML and the data
 * of every page (once each), and the browser keeps it: the hash in the name
 * changes with the drawing, so the file is cached for good.
 */

/** Where the files are served. */
export const VISUALS_PATH = "/visuals";

/** Cache-Control of a file: its name changes whenever it does. */
export const VISUAL_CACHE = "public, max-age=31536000, immutable";

/** Below this width a frame hides the smallest details (@max-xs: 20rem). */
const SMALL_FRAME = 320;
/** The frame of a card, 4:3, where frames are that small. */
const CARD_RATIO = 4 / 3;

export type VisualFile = {
  /** The file name, with the hash: werkbank.1a2b3c4d5e.svg. */
  name: string;
  /** The path of the file on the site. */
  href: string;
  /** The SVG document. */
  svg: string;
  /** The size the file shows, in the units of the drawing. */
  width: number;
  height: number;
};

/** Every line keeps its width in CSS pixels, with round ends and corners. */
const LINES =
  ":where(path,polygon,line,circle):not(.relief-ribbon){vector-effect:non-scaling-stroke;stroke-linecap:round;stroke-linejoin:round}";

/** A class name as a CSS selector: fill-holz/45 as .fill-holz\/45. */
const selector = (name: string): string =>
  `.${name.replace(/[^a-zA-Z0-9_-]/g, "\\$&")}`;

/** A token color, with the opacity of /45 as the last two hex digits. */
const color = (name: string, opacity: string | undefined): string => {
  if (!(name in THEME_COLORS)) {
    throw new Error(`visual files: ${name} is not a color token`);
  }
  const value = THEME_COLORS[name as ThemeColor];
  return opacity === undefined
    ? value
    : `${value}${Math.round((Number(opacity) / 100) * 255)
        .toString(16)
        .padStart(2, "0")}`;
};

/** The colors of the drawings, in the words of Tailwind. */
const COLOR_CLASS = /^(fill|stroke|stop)-([a-z-]+?)(?:\/(\d+))?$/;
const PROPERTY = { fill: "fill", stroke: "stroke", stop: "stop-color" };

/**
 * The style of one class of the drawings, with the values of the tokens:
 * fill-holz, stroke-graphit/30, stop-weiss, fill-none, the paints of the
 * light (paint-front, PaintDefs). Any other class stops the build.
 */
const ruleOf = (name: string): string | undefined => {
  if (name === "relief-ribbon" || name === "@max-xs:hidden") {
    return undefined;
  }
  if (name === "fill-none") {
    return `${selector(name)}{fill:none}`;
  }
  if (name.startsWith("paint-")) {
    return `${selector(name)}{fill:url(#${name.slice("paint-".length)})}`;
  }
  const match = name.match(COLOR_CLASS);
  if (!match) {
    throw new Error(`visual files: no style for the class ${name}`);
  }
  const [, kind, token, opacity] = match;
  return `${selector(name)}{${PROPERTY[kind as keyof typeof PROPERTY]}:${color(token, opacity)}}`;
};

const classesOf = (markup: string): string[] => [
  ...new Set(
    [...markup.matchAll(/class="([^"]*)"/g)].flatMap((match) =>
      match[1].split(/\s+/).filter(Boolean),
    ),
  ),
];

const round = (value: number): number => Math.round(value * 100) / 100;

/** Builds the file of a motif. */
const build = (motif: VisualMotif): VisualFile => {
  const scene = MOTIFS[motif];
  const [left, top, right, bottom] = scene.bounds;
  const [width, height] = scene.size;
  const ratio = width / height;
  const body = svgMarkup(
    createElement(Fragment, null, [
      createElement(PaintDefs, { key: "paints" }),
      createElement(scene.Drawing, { key: "drawing" }),
    ]),
  );
  const classes = classesOf(body);

  // Small details hide in small frames: in a card of 20rem, the drawing
  // is as wide as this; the file is wider by what it takes in past it.
  const smallDrawing = Math.min(
    (scene.maxWidth / 100) * SMALL_FRAME,
    (scene.maxHeight / 100) * (SMALL_FRAME / CARD_RATIO) * ratio,
  );
  const smallFile = Math.round((smallDrawing * (right - left)) / width);
  // In XML the < of the media query is written &lt;.
  const rules = [
    LINES,
    ...classes.map(ruleOf).filter((rule): rule is string => !!rule),
    ...(classes.includes("@max-xs:hidden")
      ? [
          `@media (width &lt; ${smallFile}px){${selector("@max-xs:hidden")}{display:none}}`,
        ]
      : []),
  ];

  const fileWidth = round(right - left);
  const fileHeight = round(bottom - top);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${left} ${top} ${fileWidth} ${fileHeight}" width="${fileWidth}" height="${fileHeight}" stroke-width="${LINE}"><style>${rules.join("")}</style>${body}</svg>`;
  const hash = createHash("sha256").update(svg).digest("hex").slice(0, 10);
  const name = `${motif}.${hash}.svg`;

  return {
    name,
    href: `${VISUALS_PATH}/${name}`,
    svg,
    width: fileWidth,
    height: fileHeight,
  };
};

const files = new Map<VisualMotif, VisualFile>();

/** The file of a motif, built once per server. */
export const visualFile = (motif: VisualMotif): VisualFile => {
  let file = files.get(motif);
  if (!file) {
    file = build(motif);
    files.set(motif, file);
  }
  return file;
};

/** Every file, for the route that serves them. */
export const visualFiles = (): VisualFile[] => VISUAL_MOTIFS.map(visualFile);
