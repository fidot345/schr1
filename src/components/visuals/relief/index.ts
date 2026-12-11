import type { ComponentType } from "react";
import type { VisualMotif } from "@/lib/visuals";
import { AusbauRelief } from "./ausbau";
import { KuecheRelief } from "./kueche";
import { SchrankRelief } from "./schrank";
import { TuerRelief } from "./tuer";
import { WerkbankRelief } from "./werkbank";

/**
 * The motifs drawn in relief (session E). /dev/ui shows them next to the
 * flat drawings; the pages keep the flat ones (src/components/visuals/)
 * until the relief ones are switched on.
 */
export const RELIEF_MOTIFS: Record<VisualMotif, ComponentType> = {
  werkbank: WerkbankRelief,
  kueche: KuecheRelief,
  schrank: SchrankRelief,
  tuer: TuerRelief,
  ausbau: AusbauRelief,
};
