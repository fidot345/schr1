import { useTranslations } from "next-intl";
import { TRIAL_DAY_HREF } from "@/components/careers/trial-day-href";
import { useJobMeta } from "@/components/careers/useJobMeta";
import { AppLink } from "@/components/ui/AppLink";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { ArrowIcon } from "@/components/ui/icons";
import { Photo } from "@/components/ui/Photo";
import { Section } from "@/components/ui/Section";
import { SlashWords } from "@/components/ui/SlashWords";
import { Words, wordsLabel } from "@/components/ui/Words";
import type { CareersBlock, JobListItem } from "@/lib/content";
import { blockPhoto } from "@/lib/photos";

type JobsProps = Pick<CareersBlock, "title" | "paragraphs"> & {
  /** The open positions, in the admin panel's order. */
  jobs: JobListItem[];
};

/**
 * "Wir suchen Verstärkung": the photograph of the marking-out on the left
 * (photo 3, by its place, src/lib/photos.ts) and on the right the heading
 * and text of the "Karriere" block, the open positions between lines, each
 * a link with an arrow, and two buttons. Below lg the photo goes on top.
 * Without open positions only the buttons stay: /karriere says how to
 * apply anyway.
 */
export function Jobs({ title, paragraphs, jobs }: JobsProps) {
  const t = useTranslations("HomePage");
  const jobMeta = useJobMeta();

  return (
    <Section labelledBy="jobs-titel">
      <Container className="grid items-center gap-x-gap gap-y-12 lg:grid-cols-12">
        <Photo
          photo={blockPhoto("homeCareers")}
          sizes="(min-width: 64rem) 42vw, 100vw"
          className="aspect-4/3 lg:col-span-5 lg:aspect-4/5"
          opens
        />
        <div className="min-w-0 lg:col-span-6 lg:col-start-7">
          <h2
            id="jobs-titel"
            data-motion="lines"
            className="text-h2"
            {...wordsLabel(title)}
          >
            <Words text={title} />
          </h2>
          <div data-motion="reveal">
            {paragraphs.map((paragraph) => (
              <p
                key={paragraph}
                className="mt-5 max-w-[34em] text-pretty text-schiefer"
              >
                {paragraph}
              </p>
            ))}
          </div>
          {jobs.length > 0 ? (
            <ul data-motion="each" className="mt-10 border-b border-linie">
              {jobs.map((job) => (
                <li key={job.id} className="border-t border-linie">
                  <AppLink
                    href={{
                      pathname: "/karriere/[slug]",
                      params: { slug: job.slug },
                    }}
                    className="flex items-center gap-4 py-6 text-graphit no-underline hover:text-graphit"
                  >
                    <span className="min-w-0 flex-auto">
                      <span className="block text-h3">
                        <span className="link-line [--link-rest:transparent]">
                          <SlashWords>{job.title}</SlashWords>
                        </span>
                      </span>
                      <span className="mt-1.5 block text-small text-schiefer">
                        {jobMeta(job)}
                      </span>
                    </span>
                    <ArrowIcon className="text-tannengruen" />
                  </AppLink>
                </li>
              ))}
            </ul>
          ) : null}
          <div
            data-motion="reveal"
            className="mt-10 flex flex-col gap-3 md:flex-row md:gap-4"
          >
            <ButtonLink href="/karriere" className="w-full md:w-auto" arrow>
              {t("openJobsCta")}
            </ButtonLink>
            <ButtonLink
              href={TRIAL_DAY_HREF}
              variant="secondary"
              className="w-full md:w-auto"
            >
              {t("trialDayCta")}
            </ButtonLink>
          </div>
        </div>
      </Container>
    </Section>
  );
}
