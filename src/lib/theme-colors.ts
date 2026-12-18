/**
 * The color tokens of the design (@theme in src/app/(frontend)/globals.css)
 * as values, for what is drawn outside the page, where the CSS variables do
 * not exist: the preview images (src/lib/preview-image.tsx) and the files of
 * the pictures drawn in code (src/lib/visual-files.ts). This is the one copy
 * of the values in code; tests/unit/tokens.test.ts keeps it equal to @theme,
 * token for token.
 */
export const THEME_COLORS = {
  papier: "#f6f4ef",
  weiss: "#ffffff",
  graphit: "#1c1a17",
  schiefer: "#5e574f",
  linie: "#e2ddd4",
  feldrand: "#8f877c",
  nacht: "#171411",
  stein: "#a89f94",
  "linie-nacht": "#3a342e",
  "feldrand-nacht": "#6e655b",
  tannengruen: "#1f4537",
  "tannengruen-dunkel": "#15332a",
  moos: "#ece8df",
  fehler: "#b42318",
  "holz-hell": "#d2bb92",
  holz: "#b98d60",
  "holz-dunkel": "#7c5a40",
  werkstatt: "#8e8378",
} as const;

export type ThemeColor = keyof typeof THEME_COLORS;
