import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Container } from "@/components/ui/Container";
import { PageIntro } from "@/components/ui/PageIntro";
import type { RichTextState } from "@/lib/content";
import { LegalText } from "./LegalText";

type LegalPageProps = {
  /** The id of the h1, the section is named by it. */
  titleId: string;
  title: string;
  body: RichTextState;
  /**
   * The concept note in a Moos box above the text: the Impressum must say
   * first that the firm is fictional (BRIEF.md section 2).
   */
  conceptNote?: boolean;
  /** What follows the text, such as the "Bildnachweis". */
  children?: ReactNode;
};

/**
 * Impressum and Datenschutz, in «Werkstatt im Licht» (session 77): the h1
 * as the first screen of every inner page (PageIntro, without a photo:
 * docs/photos.md), optionally the concept note, the text from
 * SiteSettings in a column that reads well, and what follows it (the
 * Impressum's "Bildnachweis").
 */
export function LegalPage({
  titleId,
  title,
  body,
  conceptNote = false,
  children,
}: LegalPageProps) {
  const tDemo = useTranslations("Demo");

  return (
    <>
      {/*
       * "Datenschutzerklärung" is wider than a 360px screen. Chrome on
       * Windows has no German hyphenation for hyphens-auto, so the heading
       * in messages carries a soft hyphen (Datenschutz-erklärung). It is
       * set whole, not word by word: the classes stay as a safety net for
       * other long words.
       */}
      <PageIntro
        id={titleId}
        title={title}
        heading={<span className="wrap-break-word hyphens-auto">{title}</span>}
      />
      <Container className="pb-16 md:pb-24">
        <div className="max-w-[44rem]">
          {/*
            Only the note rises in with the first screen; the text stands, so
            the browser can hold a reader's place in it (scroll anchoring,
            which the blocks of the first screen are kept out of).
          */}
          {conceptNote ? (
            <p
              data-motion="enter"
              className="mt-4 bg-moos p-6 font-medium [--motion-index:2]"
            >
              {tDemo("notice")}
            </p>
          ) : null}
          <LegalText data={body} className="mt-10" />
        </div>
        {children}
      </Container>
    </>
  );
}
