import { CodeVisual } from "@/components/ui/CodeVisual";
import type { VisualMotif } from "@/lib/visuals";

/**
 * The motif of the finished wardrobe. The built-in wardrobe of the services
 * stands in for it: a motif of its own would be a new option of the
 * `visual` field in Payload and with it a new migration.
 */
export const WARDROBE_MOTIF: VisualMotif = "schrank";

/**
 * The finished wardrobe drawn in code, BRIEF.md section 4 "Загрузка" and
 * "Запасной вариант", with its caption from messages (Visuals.schrank).
 * Drawn in relief, like every picture, and still: CodeVisual, not
 * TiltVisual, as the scene takes its place. A server component: the page
 * hands it to WardrobeSection, so the drawing comes as markup and adds no
 * JavaScript to the client section. It fills the box it is put in, which
 * keeps the size of the photo it replaced.
 */
export function WardrobePicture() {
  return <CodeVisual motif={WARDROBE_MOTIF} frameClassName="size-full" />;
}
