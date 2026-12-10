/*
 * The motifs of the pictures drawn in code (src/components/ui/CodeVisual.tsx),
 * docs/css-visuals-analysis.md, 2.3. No JSX here: the Payload collections
 * will take their select field from this list without pulling in React.
 * Every key has a drawing in src/components/visuals/ and a caption under
 * Visuals.<key> in messages/de.json and messages/en.json.
 *
 * Session D1 draws the motifs of the home page and the services; the
 * projects, the workshop, the careers and the finished wardrobe follow.
 */
export const VISUAL_MOTIFS = [
  "werkbank",
  "kueche",
  "schrank",
  "tuer",
  "ausbau",
] as const;

export type VisualMotif = (typeof VISUAL_MOTIFS)[number];

/**
 * The motif of a `visual` field from Payload, or null when the field is
 * empty (an entry saved before the field existed, about and careers) or
 * holds a key this code no longer draws.
 */
export const toVisual = (value: unknown): VisualMotif | null =>
  VISUAL_MOTIFS.find((motif) => motif === value) ?? null;
