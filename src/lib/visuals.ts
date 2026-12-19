/*
 * The keys of the `visual` select of Services, Projects and the home page
 * (docs/upgrade-brief.md, `<technology>`): once the motifs of the pictures
 * drawn in code, since B2 and B3 the keys by which a service or a project
 * picks its photograph (src/lib/photos.ts, photoFor). The drawings went in
 * session 78; the keys stay, so Maxon's production content stays valid. No
 * JSX here: the Payload collections take their select field from this list
 * without pulling in React.
 *
 * The list is also the options of the select in the database: a new key
 * needs a migration, and new keys go at the end.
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
