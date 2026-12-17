import { useTranslations } from "next-intl";
import { TRIAL_DAY_HREF } from "@/components/careers/trial-day-href";
import { useJobMeta } from "@/components/careers/useJobMeta";
import { AppLink } from "@/components/ui/AppLink";
import { ButtonLink } from "@/components/ui/Button";
import { CodeVisual } from "@/components/ui/CodeVisual";
import { Container } from "@/components/ui/Container";
import { ArrowRightIcon } from "@/components/ui/icons";
import { Section } from "@/components/ui/Section";
import { SlashWords } from "@/components/ui/SlashWords";
import type { CareersBlock, JobListItem } from "@/lib/content";

type JobsProps = Pick<CareersBlock, "title" | "paragraphs" | "visual"> & {
  /** The open positions, in the admin panel's order. */
  jobs: JobListItem[];
};

/**
 * "Wir suchen Verstärkung", mockup 01g: the picture on the left and on the
 * right the heading and text of the "Karriere" block, the open positions
 * between lines, each a link with an arrow, and two buttons. Below 856px of
 * width the picture goes on top. It is drawn in code (CodeVisual) and stands
 * alone, so it is an image with its caption; 4:3, so the wall above the
 * bench stays low at every width. It keeps still: on the home page only the
 * Hero tilts. Without open positions only the buttons stay: /karriere says
 * how to apply anyway.
 */
export function Jobs({ title, paragraphs, visual, jobs }: JobsProps) {
  const t = useTranslations("HomePage");
  const jobMeta = useJobMeta();

  return (
    <Section labelledBy="jobs-titel">
      <Container className="flex flex-wrap items-center gap-14">
        <CodeVisual
          motif={visual}
          frameClassName="aspect-4/3 min-w-0 flex-[5_1_340px]"
          parallax
        />
        <div data-motion="reveal" className="min-w-0 flex-[7_1_460px]">
          <h2 id="jobs-titel" className="font-display text-h2">
            {title}
          </h2>
          {paragraphs.map((paragraph) => (
            <p key={paragraph} className="mt-4 max-w-[34em]">
              {paragraph}
            </p>
          ))}
          {jobs.length > 0 ? (
            <ul className="mt-8 border-b border-linie">
              {jobs.map((job) => (
                <li key={job.id} className="border-t border-linie">
                  <AppLink
                    href={{
                      pathname: "/karriere/[slug]",
                      params: { slug: job.slug },
                    }}
                    className="group flex items-center gap-4 py-5 text-graphit no-underline"
                  >
                    <span className="min-w-0 flex-auto">
                      <span className="block font-display text-h4 soft-colors group-hover:text-tannengruen-dunkel group-hover:underline">
                        <SlashWords>{job.title}</SlashWords>
                      </span>
                      <span className="mt-0.5 block text-small text-schiefer">
                        {jobMeta(job)}
                      </span>
                    </span>
                    <ArrowRightIcon
                      size={22}
                      className="shrink-0 text-tannengruen"
                    />
                  </AppLink>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="mt-8 flex flex-col gap-3 md:flex-row md:gap-4">
            <ButtonLink href="/karriere" className="w-full md:w-auto">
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
