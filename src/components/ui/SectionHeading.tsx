import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { AppHref } from "./AppLink";
import { TextLink } from "./TextLink";
import { Words, wordsLabel } from "./Words";

type SectionHeadingProps = {
  /** The id the Section points at with aria-labelledby. */
  id: string;
  title: string;
  /** A sentence with the title: under it, or beside it with `introBeside`. */
  intro?: string;
  /** The intro stands in the right column, at the foot of the title. */
  introBeside?: boolean;
  /** A link at the right end of the head, "Alle Referenzen ansehen". */
  link?: { href: AppHref; label: string; arrow?: boolean | "down" };
  /** On a dark band the intro is Stein, not Schiefer. */
  dark?: boolean;
  className?: string;
  /**
   * The size of the title: an h2, or the heading beside the 3D scene
   * (scene-title in globals.css).
   */
  titleClassName?: "text-h2" | "scene-title";
  /**
   * The lines of the title rise in as it scrolls into view and the rest
   * follows; at rest without it (src/lib/motion.ts).
   */
  reveal?: boolean;
  /** More under the title and the intro, in the title's column. */
  children?: ReactNode;
};

/**
 * The head of a section: its h2, large and light, with an introduction and
 * a link. From 896px the head has two columns, the title on the left and
 * the link (or the intro) at the right end, at the foot of the title.
 */
export function SectionHeading({
  id,
  title,
  intro,
  introBeside = false,
  link,
  dark = false,
  className,
  titleClassName = "text-h2",
  reveal = false,
  children,
}: SectionHeadingProps) {
  const introText = intro ? (
    <p
      data-motion={reveal ? "reveal" : undefined}
      className={cn(
        "max-w-[32em] text-lead",
        dark ? "text-stein" : "text-schiefer",
        !introBeside && "mt-4",
      )}
    >
      {intro}
    </p>
  ) : null;
  const beside = link ?? (introBeside ? intro : undefined);

  return (
    <div
      className={cn(
        "grid gap-x-12 gap-y-5",
        beside && "min-[56rem]:grid-cols-[7fr_5fr] min-[56rem]:items-end",
        className,
      )}
    >
      <div className="min-w-0">
        <h2
          id={id}
          data-motion={reveal ? "lines" : undefined}
          className={titleClassName}
          {...wordsLabel(title)}
        >
          <Words text={title} />
        </h2>
        {introBeside ? null : introText}
        {children}
      </div>
      {link ? (
        <div
          data-motion={reveal ? "reveal" : undefined}
          className="min-[56rem]:justify-self-end"
        >
          <TextLink href={link.href} arrow={link.arrow ?? true}>
            {link.label}
          </TextLink>
        </div>
      ) : introBeside ? (
        introText
      ) : null}
    </div>
  );
}
