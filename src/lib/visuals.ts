/*
 * The motifs of the pictures drawn in code (src/components/ui/CodeVisual.tsx),
 * docs/css-visuals-analysis.md, 2.3. No JSX here: the Payload collections
 * will take their select field from this list without pulling in React.
 * Every key has a drawing in src/components/visuals/ and a caption under
 * Visuals.<key> in messages/de.json and messages/en.json.
 *
 * The first five belong to the home page and the services, the last four
 * each to one project (session 69, docs/design-audit.md E2). The list is
 * also the options of the select in the database: a new key needs a
 * migration, and new keys go at the end.
 */
export const VISUAL_MOTIFS = [
  "werkbank",
  "kueche",
  "schrank",
  "tuer",
  "ausbau",
  "dachschraege",
  "garderobe",
  "badmoebel",
  "buecherwand",
] as const;

export type VisualMotif = (typeof VISUAL_MOTIFS)[number];

/**
 * The motif of a `visual` field from Payload, or null when the field is
 * empty (an entry saved before the field existed, about and careers) or
 * holds a key this code no longer draws.
 */
export const toVisual = (value: unknown): VisualMotif | null =>
  VISUAL_MOTIFS.find((motif) => motif === value) ?? null;
