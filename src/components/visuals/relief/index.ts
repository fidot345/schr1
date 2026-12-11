import type { ComponentType } from "react";
import type { VisualMotif } from "@/lib/visuals";
import { SchrankRelief } from "./schrank";
import { WerkbankRelief } from "./werkbank";

/**
 * The motifs drawn in relief so far (session E): a sample of two for
 * Maxon. The other motifs follow once he likes the sample; until then
 * CodeVisual draws them flat (src/components/visuals/index.ts).
 */
export const RELIEF_MOTIFS: Partial<Record<VisualMotif, ComponentType>> = {
  werkbank: WerkbankRelief,
  schrank: SchrankRelief,
};
