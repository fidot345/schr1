import type { ReactNode } from "react";
import { NextSteps } from "@/components/form/NextSteps";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { PageIntro } from "@/components/ui/PageIntro";
import type { Photo as PhotoEntry } from "@/lib/photos";

type ThanksPageProps = {
  title: string;
  text: string;
  /** "Rufen Sie uns an …", or nothing without a phone. */
  call: ReactNode;
  /** The button to the home page. */
  home: string;
  /** A quiet way on beside it. */
  link: ReactNode;
  /** What happens next, three steps. */
  steps: [string, string, string];
  /** A small detail of the trade (docs/photos.md: 15 or 16). */
  photo: PhotoEntry;
};

/**
 * A thank-you page after a form (/anfrage/danke, /karriere/danke), in
 * «Werkstatt im Licht» (session 77): the title and the text as the first
 * screen of every inner page, a small detail photograph beside them from
 * lg, the ways on, and under a line what happens next.
 */
export function ThanksPage({
  title,
  text,
  call,
  home,
  link,
  steps,
  photo,
}: ThanksPageProps) {
  return (
    <>
      <PageIntro
        id="danke-titel"
        title={title}
        lead={text}
        photo={photo}
        photoClassName="aspect-4/3 lg:aspect-square"
        photoSizes="(min-width: 64rem) 42vw, 100vw"
      >
        {call ? <p className="max-w-[34em]">{call}</p> : null}
        <div className="mt-8 flex flex-col items-start gap-4 md:flex-row md:items-center md:gap-6">
          <ButtonLink href="/" arrow className="w-full md:w-auto">
            {home}
          </ButtonLink>
          {link}
        </div>
      </PageIntro>
      <Container className="pb-16 md:pb-24">
        <aside
          aria-labelledby="danke-danach"
          data-motion="reveal"
          className="mt-section max-w-[40rem] border-t border-linie pt-10"
        >
          <NextSteps headingId="danke-danach" steps={steps} />
        </aside>
      </Container>
    </>
  );
}
