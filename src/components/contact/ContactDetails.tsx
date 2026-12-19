import { useTranslations } from "next-intl";
import { Fragment } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Mass } from "@/components/ui/Mass";
import { PageIntro } from "@/components/ui/PageIntro";
import { TextLink } from "@/components/ui/TextLink";
import type { ContactDetails as ContactDetailsData } from "@/lib/content";
import { telHref } from "@/lib/phone";
import { blockPhoto } from "@/lib/photos";
import { addressLines } from "@/lib/text";

type ContactDetailsProps = ContactDetailsData;

/**
 * /kontakt, BRIEF.md section 2, in «Werkstatt im Licht» (session 77): the
 * h1 with the lead, the phone number at the top of the scale, the e-mail
 * and the address, beside the windows of a workshop from lg (photo 20, by
 * block: docs/photos.md); under it, over a line, the opening hours, where
 * we work and the request button. No map: the town is fictional. The page
 * has no mobile action bar, so the button is here.
 */
export function ContactDetails({
  company,
  openingHours,
  serviceArea,
}: ContactDetailsProps) {
  const t = useTranslations("ContactPage");
  const tel = telHref(company.phone);
  // Missing parts are left out; with none, there is no address at all.
  const address = [company.name, ...addressLines(company)].filter(Boolean);

  return (
    <>
      <PageIntro
        id="kontakt-titel"
        title={t("title")}
        lead={t("intro")}
        photo={blockPhoto("contact")}
        photoClassName="aspect-4/3 lg:aspect-4/5"
      >
        {tel && company.phone ? (
          <TextLink
            href={tel}
            tone="plain"
            className="inline-block text-tel-lg text-tannengruen no-underline"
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
      </PageIntro>

      <Container className="pb-16 md:pb-24">
        <div
          data-motion="stagger"
          className="mt-section grid gap-x-gap gap-y-12 border-t border-linie pt-10 md:grid-cols-12"
        >
          {openingHours.length > 0 ? (
            <div className="min-w-0 md:col-span-4">
              <h2 className="grid gap-4 text-h4">
                {t("hoursTitle")}
                <Mass className="max-w-24 text-tannengruen" />
              </h2>
              <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-8 gap-y-2">
                {openingHours.map((row) => (
                  <Fragment key={row.id}>
                    <dt className="font-medium">{row.days}</dt>
                    <dd>{t("hours", { hours: row.hours })}</dd>
                  </Fragment>
                ))}
              </dl>
            </div>
          ) : null}
          {serviceArea.length > 0 ? (
            <div className="min-w-0 md:col-span-5">
              <h2 className="grid gap-4 text-h4">
                {t("areaTitle")}
                <Mass className="max-w-24 text-tannengruen" />
              </h2>
              {serviceArea.map((paragraph) => (
                <p key={paragraph} className="mt-5 max-w-[34em]">
                  {paragraph}
                </p>
              ))}
            </div>
          ) : null}
          <div className="min-w-0 md:col-span-3 md:self-end">
            <ButtonLink href="/anfrage" arrow className="w-full md:w-auto">
              {t("requestCta")}
            </ButtonLink>
          </div>
        </div>
      </Container>
    </>
  );
}
