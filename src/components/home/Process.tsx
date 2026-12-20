import { useTranslations } from "next-intl";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Mass } from "@/components/ui/Mass";
import { Photo } from "@/components/ui/Photo";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { blockPhoto } from "@/lib/photos";

export type ProcessStep = { title: string; text: string };

export type ProcessContent = {
  /** The four steps, from the measuring to the installation. */
  steps: ProcessStep[];
  /** The sentence beside the title: how long it takes. */
  note?: string;
};

/**
 * "So läuft Ihr Auftrag" as the dark band of the workshop: the title with
 * how long it takes, the wall of tools across the window (photo 18), then
 * the steps in a row, each a number with a dimension line, a title and a
 * line of text, and under a thin line the request button.
 *
 * From md a line of text stands upright along the left edge of the photo,
 * read from the bottom up, «GEBAUT IN WENDELFING», under a thin line of the
 * frame that runs up the photo (decision 15, session 79): in the margin of
 * the page, so the photo starts after it and no word lies on the photo. It
 * stands still. On a phone the margin is too narrow for it, and the photo
 * takes the whole window as before.
 */
export function Process({ steps, note }: ProcessContent) {
  const t = useTranslations("HomePage");
  const tProcess = useTranslations("Process");

  return (
    <Section variant="dark" labelledBy="ablauf-titel">
      <Container>
        <SectionHeading
          id="ablauf-titel"
          title={tProcess("title")}
          intro={note}
          introBeside
          dark
          reveal
        />
      </Container>
      <div className="mt-10 md:mt-16 md:grid md:grid-cols-[var(--spacing-gutter)_minmax(0,1fr)] xl:mt-20">
        <div
          data-process-mark=""
          className="flex flex-col items-center gap-4 pb-1 max-md:hidden"
        >
          <span aria-hidden="true" className="w-px flex-1 bg-feldrand-nacht" />
          <p className="text-upright text-label tracking-[0.2em] text-stein uppercase">
            {tProcess("mark")}
          </p>
        </div>
        <Photo
          photo={blockPhoto("homeProcess")}
          sizes="(min-width: 48rem) 96vw, 100vw"
          className="h-80 sm:h-112 lg:h-160 2xl:h-184"
          opens
          dark
        />
      </div>
      <Container>
        <ol
          data-motion="stagger"
          className="mt-12 grid gap-x-gap gap-y-12 sm:grid-cols-2 md:mt-20 xl:grid-cols-4"
        >
          {steps.map((step, index) => (
            <li key={step.title}>
              <div className="mb-6 flex items-center gap-4 text-stein">
                <span className="text-label tabular-nums tracking-[0.04em]">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <Mass className="flex-1" />
              </div>
              <h3 className="text-h3">{step.title}</h3>
              <p className="mt-3 max-w-[32ch] text-small text-stein">
                {step.text}
              </p>
            </li>
          ))}
        </ol>
        <div
          data-motion="reveal"
          className="mt-12 border-t border-linie-nacht pt-8 md:mt-20"
        >
          <ButtonLink href="/anfrage" variant="light" arrow>
            {t("requestCta")}
          </ButtonLink>
        </div>
      </Container>
    </Section>
  );
}
