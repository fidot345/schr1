/*
 * The values of the look «Werkstatt im Licht» for the style page /dev/stil
 * (docs/upgrade-brief.md, `<concept>`; B1, step 3). They live on that page
 * only: the site's tokens in `@theme` change in B2, after Fedor has looked.
 * No JSX and no font imports here, so tests can read the numbers.
 */

/** The palette: the starting values of `<concept>`, tuned for contrast. */
export const STIL_COLORS = {
  paper: "#F6F4EF",
  ink: "#1C1A17",
  muted: "#5E574F",
  line: "#E2DDD4",
  field: "#8F877C",
  dark: "#171411",
  mutedOnDark: "#A89F94",
  lineOnDark: "#3A342E",
  fieldOnDark: "#6E655B",
  accent: "#1F4537",
} as const;

export type StilColor = keyof typeof STIL_COLORS;

/** The colours as custom properties of the page's root element. */
export const colorVariables = (): Record<string, string> =>
  Object.fromEntries(
    Object.entries(STIL_COLORS).map(([name, hex]) => [
      `--${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`,
      hex,
    ]),
  );

const channel = (value: number): number => {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

/** Relative luminance of "#RRGGBB", WCAG 2.2. */
export const luminance = (hex: string): number => {
  const [red, green, blue] = [1, 3, 5].map((at) =>
    channel(Number.parseInt(hex.slice(at, at + 2), 16)),
  );
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

/** Contrast ratio of two colours, WCAG 2.2: 1 to 21. */
export const contrast = (one: string, other: string): number => {
  const [light, dark] = [luminance(one), luminance(other)].sort(
    (a, b) => b - a,
  );
  return (light + 0.05) / (dark + 0.05);
};

export type ContrastPair = {
  /** What is drawn. */
  front: StilColor;
  /** What it is drawn on. */
  back: StilColor;
  /** 4.5 for text, 3 for large text, borders of fields and graphics. */
  needs: 4.5 | 3;
};

/** Every pair of the look in which one colour is read against another. */
export const CONTRAST_PAIRS: readonly ContrastPair[] = [
  { front: "ink", back: "paper", needs: 4.5 },
  { front: "muted", back: "paper", needs: 4.5 },
  { front: "accent", back: "paper", needs: 4.5 },
  { front: "paper", back: "ink", needs: 4.5 },
  { front: "paper", back: "accent", needs: 4.5 },
  { front: "field", back: "paper", needs: 3 },
  { front: "paper", back: "dark", needs: 4.5 },
  { front: "mutedOnDark", back: "dark", needs: 4.5 },
  { front: "fieldOnDark", back: "dark", needs: 3 },
  { front: "ink", back: "mutedOnDark", needs: 4.5 },
];

/** The two font pairs of `<concept>`; Fedor picks one before B2. */
export const FONT_PAIRS = [
  {
    id: "1",
    sans: "Albert Sans",
    serif: "Instrument Serif Italic",
  },
  {
    id: "2",
    sans: "Hanken Grotesk",
    serif: "Newsreader Italic",
  },
] as const;

export type PairId = (typeof FONT_PAIRS)[number]["id"];

/** The pair of the address (`?pair=2`); pair 1 for anything else. */
export const pairOf = (value: unknown): PairId => (value === "2" ? "2" : "1");

export type TypeStep = {
  /** The step's name and the class of stil.module.css that draws it. */
  name:
    | "display"
    | "h1"
    | "h2"
    | "h3"
    | "statement"
    | "lead"
    | "body"
    | "small"
    | "label";
  /** Size on a phone (390 px) and on a monitor (1920 px), in px. */
  size: readonly [number, number];
  weight: 300 | 400 | 500;
  lineHeight: number;
  /** Letter spacing in em. */
  tracking: number;
};

/** The type scale; stil.module.css draws each step with the same numbers. */
export const TYPE_SCALE: readonly TypeStep[] = [
  {
    name: "display",
    size: [46, 120],
    weight: 300,
    lineHeight: 1,
    tracking: -0.035,
  },
  {
    name: "h1",
    size: [40, 80],
    weight: 300,
    lineHeight: 1.05,
    tracking: -0.03,
  },
  {
    name: "h2",
    size: [32, 56],
    weight: 300,
    lineHeight: 1.1,
    tracking: -0.025,
  },
  {
    name: "h3",
    size: [22, 28],
    weight: 400,
    lineHeight: 1.25,
    tracking: -0.01,
  },
  {
    name: "statement",
    size: [28, 60],
    weight: 300,
    lineHeight: 1.2,
    tracking: -0.02,
  },
  {
    name: "lead",
    size: [19, 22],
    weight: 400,
    lineHeight: 1.5,
    tracking: -0.005,
  },
  { name: "body", size: [17, 18], weight: 400, lineHeight: 1.6, tracking: 0 },
  { name: "small", size: [15, 15], weight: 400, lineHeight: 1.5, tracking: 0 },
  {
    name: "label",
    size: [15, 15],
    weight: 500,
    lineHeight: 1.3,
    tracking: 0.01,
  },
];
