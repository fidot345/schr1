import { useTranslations } from "next-intl";
import { Fragment } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { TextLink } from "@/components/ui/TextLink";
import { Words, wordsLabel } from "@/components/ui/Words";
import type { CompanyData, OpeningHoursRow } from "@/lib/content";
import { telHref } from "@/lib/phone";
import { addressLines } from "@/lib/text";

type ContactProps = {
  /** Phone, e-mail and address of the firm, from SiteSettings. */
  company: CompanyData;
  openingHours: OpeningHoursRow[];
  /** "Wo wir arbeiten" from SiteSettings, in paragraphs. */
  serviceArea: string[];
};

/**
 * "Sprechen Sie mit uns", the last block before the footer, under a thin
 * line. On the left the title, the intro, the phone number large and light,
 * the e-mail and the address; on the right the opening hours, the area of
 * work and the request button.
 */
export function Contact({ company, openingHours, serviceArea }: ContactProps) {
  const t = useTranslations("HomePage");
  const tel = telHref(company.phone);
  // Missing parts are left out; with none, there is no address at all.
  const address = addressLines(company);

  return (
    <Section
      variant="line"
      labelledBy="kontakt-titel"
      className="py-section md:py-section"
    >
      <Container
        data-motion="stagger"
        className="grid gap-x-gap gap-y-14 lg:grid-cols-12"
      >
        <div className="min-w-0 lg:col-span-6">
          <h2
            id="kontakt-titel"
            className="text-h2"
            {...wordsLabel(t("contactTitle"))}
          >
            <Words text={t("contactTitle")} />
          </h2>
          <p className="mt-5 max-w-[32em] text-lead text-schiefer">
            {t("contactIntro")}
          </p>
          {tel && company.phone ? (
            <TextLink
              href={tel}
              tone="plain"
              className="mt-9 inline-block text-tel-lg text-graphit no-underline hover:text-tannengruen"
            >
              {company.phone}
            </TextLink>
          ) : null}
          {company.email ? (
            <p className="mt-3">
              <TextLink href={`mailto:${company.email}`} tone="plain">
                {company.email}
              </TextLink>
            </p>
          ) : null}
          {address.length > 0 ? (
            <address className="mt-5 text-schiefer not-italic">
              {address.map((line, index) => (
                <Fragment key={line}>
                  {index > 0 ? <br /> : null}
                  {line}
                </Fragment>
              ))}
            </address>
          ) : null}
        </div>

        <div className="min-w-0 lg:col-span-5 lg:col-start-8">
          {openingHours.length > 0 ? (
            <>
              <h3 className="text-h3">{t("contactHours")}</h3>
              <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-8 gap-y-2 border-t border-linie pt-5">
                {openingHours.map((row) => (
                  <Fragment key={row.id}>
                    <dt className="font-medium">{row.days}</dt>
                    <dd>{t("hours", { hours: row.hours })}</dd>
                  </Fragment>
                ))}
              </dl>
            </>
          ) : null}
          {serviceArea.map((paragraph) => (
            <p key={paragraph} className="mt-6 max-w-[34em] text-schiefer">
              {paragraph}
            </p>
          ))}
          <ButtonLink href="/anfrage" className="mt-9 w-full md:w-auto" arrow>
            {t("requestCta")}
          </ButtonLink>
        </div>
      </Container>
    </Section>
  );
}
