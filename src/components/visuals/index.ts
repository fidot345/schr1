import type { VisualMotif } from "@/lib/visuals";
import { ausbau } from "./ausbau";
import { badmoebel } from "./badmoebel";
import { buecherwand } from "./buecherwand";
import { dachschraege } from "./dachschraege";
import { garderobe } from "./garderobe";
import { kueche } from "./kueche";
import { schrank } from "./schrank";
import type { Motif } from "./solid";
import { tuer } from "./tuer";
import { werkbank } from "./werkbank";

/**
 * Every motif of src/lib/visuals.ts in relief (sessions 55–57 and 69): its
 * drawing, which becomes a file of its own (src/lib/visual-files.ts), and
 * the room it stands in. The parts the drawings are built of are in
 * solid.tsx.
 */
export const MOTIFS: Record<VisualMotif, Motif> = {
  werkbank,
  kueche,
  schrank,
  tuer,
  ausbau,
  dachschraege,
  garderobe,
  badmoebel,
  buecherwand,
};

export type { Floor, Motif } from "./solid";
