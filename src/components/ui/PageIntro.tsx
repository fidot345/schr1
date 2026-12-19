import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { Photo as PhotoEntry } from "@/lib/photos";
import { Container } from "./Container";
import { Photo } from "./Photo";
import { Section } from "./Section";
import { Words, wordsLabel } from "./Words";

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
   * The photo of the first screen, the page's largest picture: fetched at
   * once, never lazily (`first`). Beside the text from lg, above it below.
   */
  photo?: PhotoEntry | null;
  /** The frame of the photo: its shape at each width. */
  photoClassName?: string;
  /** The widths the photo takes, for the browser's choice of file. */
  photoSizes?: string;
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
 * The first screen of an inner page in «Werkstatt im Licht» (session 77,
 * B3): light paper under the header, the title large and light (h1), the
 * lead beside a photograph from lg — the title on the left, the photo on
 * the right, top edges level — and below lg the photo on top, as on the
 * home page. The title comes in word by word, the rest rises in after it
 * (AGENTS.md rule 13: by CSS alone, from the first frame); the photo
 * lags a little behind the page as it is scrolled away, as the home
 * page's does (Photo drift, decision 13). Without a photo the text takes the
 * width it reads well at.
 */
export function PageIntro({
  id,
  title,
  kicker,
  heading,
  lead,
  photo,
  photoClassName = "aspect-4/3 lg:aspect-4/5",
  photoSizes = "(min-width: 64rem) 42vw, 100vw",
  children,
  bottom = "default",
  after,
}: PageIntroProps) {
  const paragraphs = lead === undefined ? [] : [lead].flat();

  return (
    <Section
      labelledBy={id}
      topSpace="none"
      className={cn(
        "pt-8 md:pt-14 lg:pt-20",
        bottom === "default" && "pb-4 md:pb-8",
      )}
    >
      <Container
        className={cn(
          "grid gap-x-gap gap-y-10",
          photo && "lg:grid-cols-12 lg:items-start",
        )}
      >
        {photo ? (
          <Photo
            photo={photo}
            sizes={photoSizes}
            className={cn(
              "lg:order-2 lg:col-span-5 lg:col-start-8",
              photoClassName,
            )}
            first
            drift
          />
        ) : null}
        <div
          data-intro-text=""
          className={cn(
            "min-w-0",
            photo ? "lg:col-span-6 lg:row-start-1" : "max-w-232",
          )}
        >
          {kicker ? (
            <div
              data-motion="enter"
              className="mb-6 text-label text-schiefer md:mb-8"
            >
              {kicker}
            </div>
          ) : null}
          {heading ? (
            <h1 id={id} data-motion="enter" className="text-h1 text-balance">
              {heading}
            </h1>
          ) : (
            <h1
              id={id}
              data-motion="enter-words"
              className="text-h1 text-balance"
              {...wordsLabel(title)}
            >
              <Words text={title} />
            </h1>
          )}
          {paragraphs.length > 0 || children ? (
            <div
              data-motion="enter"
              className="mt-8 grid max-w-[34em] gap-4 [--motion-index:2] md:mt-10"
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
      {after}
    </Section>
  );
}
