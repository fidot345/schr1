import { useTranslations } from "next-intl";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { Words, wordsLabel } from "@/components/ui/Words";
import { TRIAL_DAY_HREF } from "./trial-day-href";

/**
 * The trial day for pupils, BRIEF.md section 2, on paper under a line
 * (session 77: no pale bands): the heading on the left, its lines rising
 * in, the short text and the button to the application form on the right
 * from lg, with "Schnuppertag / Praktikum" chosen. The
 * home page's "Schnuppertag anfragen" leads to the form the same way.
 */
export function TrialDay() {
  const t = useTranslations("CareersPage");

  return (
    <Section variant="line" labelledBy="schnuppertag-titel">
      <Container className="grid gap-x-gap gap-y-6 lg:grid-cols-12">
        <h2
          id="schnuppertag-titel"
          data-motion="lines"
          className="text-h2 lg:col-span-6"
          {...wordsLabel(t("trialTitle"))}
        >
          <Words text={t("trialTitle")} />
        </h2>
        <div data-motion="reveal" className="lg:col-span-5 lg:col-start-8">
          <p className="max-w-[34em] text-lead">{t("trialText")}</p>
          <ButtonLink
            href={TRIAL_DAY_HREF}
            arrow
            className="mt-8 w-full md:w-auto"
          >
            {t("trialCta")}
          </ButtonLink>
        </div>
      </Container>
    </Section>
  );
}
