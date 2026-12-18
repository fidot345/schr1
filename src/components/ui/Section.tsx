import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/*
 * A section of a page. The space above is the rhythm of the look
 * (--spacing-section: 96px on a phone, 167px at 1440, 200px at 1920); the
 * content goes into a Container inside. A band right after another band
 * has no space above: the two grounds meet, without a strip of the page
 * between them.
 *
 * default: no background, paper
 * dark:    a dark, warm band where the workshop speaks, "So arbeiten wir":
 *          Nacht with paper text; links, the focus ring and the grounds of
 *          photos inside follow
 * moos:    a quiet band on a Moos ground (pages that B3 restyles)
 * line:    a band with a line on top, the last block of a page
 */
export type SectionVariant = "default" | "dark" | "moos" | "line";

const BAND_SPACE = "mt-section [[data-band]+&]:mt-0";

const VARIANT: Record<SectionVariant, { space: string; look: string }> = {
  default: { space: "pt-section", look: "" },
  dark: {
    space: BAND_SPACE,
    look: "focus-ring-light bg-nacht py-section text-papier [--link-rest:var(--color-stein)] [--photo-ground:var(--color-linie-nacht)]",
  },
  moos: { space: BAND_SPACE, look: "bg-moos py-16 md:py-24" },
  line: {
    space: BAND_SPACE,
    look: "border-t border-linie py-16 md:py-24",
  },
};

type SectionProps = {
  variant?: SectionVariant;
  /**
   * The id of the section's heading: every section is named by it. Two ids
   * with a space between them when two headings share the section.
   */
  labelledBy: string;
  id?: string;
  /**
   * "none" drops the space above, for a section that sets its own,
   * like the first screen of a page.
   */
  topSpace?: "default" | "none";
  className?: string;
  children: ReactNode;
};

export function Section({
  variant = "default",
  labelledBy,
  id,
  topSpace = "default",
  className,
  children,
}: SectionProps) {
  const { space, look } = VARIANT[variant];

  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      data-band={variant === "default" ? undefined : ""}
      className={cn(topSpace === "default" && space, look, className)}
    >
      {children}
    </section>
  );
}
