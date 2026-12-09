import type { ComponentType } from "react";
import type { VisualMotif } from "@/lib/visuals";
import { Ausbau } from "./ausbau";
import { Kueche } from "./kueche";
import { Schrank } from "./schrank";
import { Tuer } from "./tuer";
import { Werkbank } from "./werkbank";

/** The drawing of every motif in src/lib/visuals.ts. */
export const MOTIFS: Record<VisualMotif, ComponentType> = {
  werkbank: Werkbank,
  kueche: Kueche,
  schrank: Schrank,
  tuer: Tuer,
  ausbau: Ausbau,
};
