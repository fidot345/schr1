import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { hasLateUmlaut, measureTitle } from "@/lib/display-type";
import type { Photo as PhotoEntry } from "@/lib/photos";
import { Container } from "./Container";
import { Photo } from "./Photo";
import { Section } from "./Section";
import { SharedPhoto } from "./SharedPhoto";
import { SizedWords } from "./SizedWords";
import { wordsLabel } from "./Words";

type PageIntroProps = {
  /** The id of the h1, which names the section. */
  id: string;
  title: string;
  /**
   * The title as it is set, where it cannot be split into words (a job's
   * "(m/w/d)", SlashWords): it rises in as a whole, as the lead does.
   */
  heading?: ReactNode;
  /** A short line above the title: the page's kind, a step, a label. */
  kicker?: ReactNode;
  /** The lead text: one paragraph, or several (the first in the lead size). */
  lead?: string | string[];
  /**
   * The photo of the first screen, the page's largest picture: across the
   * whole window under the title and the lead, fetched at once and before
   * the others, never lazily (`first`).
   */
  photo?: PhotoEntry | null;
  /**
   * The name the photo carries through a change of page, from its card
   * (src/lib/view-transitions.ts): a project's and a service's photo.
   */
  photoTransition?: string;
  /** What follows the lead: buttons, links, a list of facts. */
  children?: ReactNode;
  /** The space under the first screen: none, when a band follows at once. */
  bottom?: "default" | "none";
  /**
   * What belongs to the section the h1 names, after the first screen: the
   * cards of a list page (/leistungen, /referenzen).
   */
  after?: ReactNode;
};

/**
 * The first screen of an inner page in «Werkstatt im Licht» (session 77;
 * decision 15, session 79): light paper under the header, the title, the
 * lead under it, and right under them the page's photo across the whole
 * width of the window — no frame around it, no text on it. The title is
 * Big Shoulders in capitals, in one line across the column where it fits
 * (decision 16, session 80; title-fit in globals.css): its width in ems is
 * known here, on the server (src/lib/display-type.ts), and the size
 * follows from the column's width — no script. A title with a letter the
 * table does not know is set in the display size and wraps. The photo's
 * shape
 * is fixed for each width (3:2 on a phone, 2:1 from md, 12:5 from xl), so
 * its place is kept before the file comes (CLS 0), and the file is the
 * one for the window's width (sizes 100vw); what stays in the picture is
 * the focus of the registry. A page without a photo has the large title
 * alone. A project's and a service's photo flow in from their card as the
 * page changes (photoTransition, SharedPhoto). The title comes in word by
 * word, the rest rises in after it
 * (AGENTS.md rule 13: by CSS alone, from the first frame); the photo
 * stands.
 */
export function PageIntro({
  id,
  title,
  kicker,
  heading,
  lead,
  photo,
  photoTransition,
  children,
  bottom = "default",
  after,
}: PageIntroProps) {
  const paragraphs = lead === undefined ? [] : [lead].flat();
  const measure = measureTitle(title, { flowing: Boolean(heading) });
  const titleClass = cn(
    "text-balance",
    measure ? "title-fit" : "text-display",
    !measure && hasLateUmlaut(title) && "lines-open",
  );
  const titleStyle = measure
    ? ({
        "--title-em": measure.line,
        "--title-word-em": measure.widest,
      } as CSSProperties)
    : undefined;

  return (
    <Section
      labelledBy={id}
      topSpace="none"
      className={cn(
        "pt-8 md:pt-14 lg:pt-20",
        bottom === "default" && "pb-4 md:pb-8",
      )}
    >
      <Container>
        <div data-intro-text="" className="@container min-w-0">
          {kicker ? (
            <div
              data-motion="enter"
              className="mb-6 text-label text-schiefer md:mb-8"
            >
              {kicker}
            </div>
          ) : null}
          {heading ? (
            <h1
              id={id}
              data-motion="enter"
              className={titleClass}
              style={titleStyle}
            >
              {heading}
            </h1>
          ) : (
            <h1
              id={id}
              data-motion="enter-words"
              className={titleClass}
              style={titleStyle}
              {...wordsLabel(title)}
            >
              <SizedWords text={title} />
            </h1>
          )}
          {paragraphs.length > 0 || children ? (
            <div
              data-motion="enter"
              className="mt-8 grid max-w-[38em] gap-4 [--motion-index:2] md:mt-10"
            >
              {paragraphs.map((paragraph, index) => (
                <p
                  key={paragraph}
                  className={index === 0 ? "text-lead" : "text-schiefer"}
                >
                  {paragraph}
                </p>
              ))}
              {children ? (
                <div className={paragraphs.length > 0 ? "mt-5" : undefined}>
                  {children}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </Container>
      {photo ? (
        <SharedPhoto name={photoTransition}>
          <Photo
            photo={photo}
            sizes="100vw"
            className="mt-10 aspect-3/2 md:mt-14 md:aspect-2/1 xl:aspect-12/5"
            first
          />
        </SharedPhoto>
      ) : null}
      {after}
    </Section>
  );
}
