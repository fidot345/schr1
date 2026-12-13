/**
 * The color tokens of the design (@theme in src/app/(frontend)/globals.css)
 * as values, for what is drawn outside the page, where the CSS variables do
 * not exist: the preview images (src/lib/preview-image.tsx) and the files of
 * the pictures drawn in code (src/lib/visual-files.ts). This is the one copy
 * of the values in code; tests/unit/tokens.test.ts keeps it equal to @theme,
 * token for token.
 */
export const THEME_COLORS = {
  papier: "#f8f9f7",
  weiss: "#ffffff",
  graphit: "#24282a",
  schiefer: "#5b6266",
  linie: "#d6dbd8",
  feldrand: "#7c8482",
  tannengruen: "#1f4537",
  "tannengruen-dunkel": "#15332a",
  moos: "#e4ebe6",
  fehler: "#b42318",
  "holz-hell": "#d2bb92",
  holz: "#b98d60",
  "holz-dunkel": "#7c5a40",
  werkstatt: "#8e8378",
} as const;

export type ThemeColor = keyof typeof THEME_COLORS;
