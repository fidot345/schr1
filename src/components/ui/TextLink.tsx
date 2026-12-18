import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";
import { AppLink } from "./AppLink";
import { ArrowIcon } from "./icons";

/*
 * Links of the look «Werkstatt im Licht».
 *
 * strong: a link that stands alone, "Alle Referenzen ansehen", "Mehr über
 *         uns": the label step in the colour of the text around it (ink on
 *         paper, paper on a dark band), a hair line under it at rest and a
 *         full line that draws over it on hover (globals.css, .link-line);
 *         44px high. With `arrow` the thin arrow follows the label, to the
 *         right or `down` for a jump further down the page.
 * plain:  a link in a text, the e-mail address: the colour, the thin
 *         underline and the hover colour of the base styles for `a`, so a
 *         link on a dark surface can still set its own colour with className.
 * muted:  small and Schiefer, for a quiet link in a text.
 */
export type TextLinkTone = "strong" | "plain" | "muted";

const TONE: Record<TextLinkTone, string | undefined> = {
  strong:
    "inline-flex min-h-11 items-center gap-3 text-label text-inherit no-underline hover:text-inherit",
  plain: undefined,
  muted: "text-xs text-schiefer hover:text-tannengruen-dunkel",
};

type TextLinkProps = ComponentProps<typeof AppLink> & {
  tone?: TextLinkTone;
  /** The thin arrow after the label; only the strong tone has it. */
  arrow?: boolean | "down";
};

export function TextLink({
  tone = "strong",
  arrow = false,
  className,
  children,
  ...rest
}: TextLinkProps) {
  if (tone !== "strong") {
    // `|| undefined`: a plain link has no classes, and class="" is just noise.
    return (
      <AppLink className={cn(TONE[tone], className) || undefined} {...rest}>
        {children}
      </AppLink>
    );
  }

  return (
    <AppLink className={cn(TONE.strong, className)} {...rest}>
      <span className="link-line">{children}</span>
      {arrow ? <ArrowIcon down={arrow === "down"} /> : null}
    </AppLink>
  );
}
