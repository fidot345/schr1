import { cn } from "@/lib/cn";

/**
 * The dimension line (Maßlinie), the look's one signature detail
 * (docs/upgrade-brief.md, `<concept>`): a thin line with a tick at each
 * end. Used sparingly: beside the number of a step, under the facts of a
 * project, in the frame of the 3D scene. It takes the colour of the text
 * around it, or its own with className. Decoration: it says nothing a
 * reader needs.
 */
export function Mass({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("mass-line", className)} />;
}
