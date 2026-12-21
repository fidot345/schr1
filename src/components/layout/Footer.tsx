import { useTranslations } from "next-intl";
import { type CSSProperties, Fragment } from "react";
import { AppLink } from "@/components/ui/AppLink";
import { Container } from "@/components/ui/Container";
import { ArrowIcon } from "@/components/ui/icons";
import { TextLink } from "@/components/ui/TextLink";
import { cn } from "@/lib/cn";
import type { CompanyData, OpeningHoursRow } from "@/lib/content";
import { displayEm } from "@/lib/display-type";
import { telHref } from "@/lib/phone";
import { addressLines } from "@/lib/text";
import { LEGAL_NAVIGATION, MAIN_NAVIGATION } from "./navigation";

type FooterProps = {
  company: CompanyData;
  openingHours: OpeningHoursRow[];
  /** The line under the address, from SiteSettings ("… seit 1989"); none when it is empty. */
  tagline: string | null;
};

const HEADING_CLASS = "font-sans text-label tracking-[0.01em] text-salbei";

/**
 * The width of a line in ems of the display font: of the company's word
 * for footer-word, of the large link for footer-ask. With a letter the
 * table does not know the default of globals.css stands: the width of
 * TANNRIEDER for the word, the size of an h2 for the link.
 */
const wordWidth = (word: string): CSSProperties | undefined => {
  const em = displayEm(word);
  return em ? ({ "--title-em": em } as CSSProperties) : undefined;
};

/*
 * Links on Tannengrün: paper, with a Linie Grün hair line that turns paper
 * on hover. inline-block makes each link as high as its line, so it is a
 * target of at least 24px (WCAG 2.5.8) and the lines stay where they are.
 * The pages stand 12px apart (gap-3; 4px until session 80): at the end of
 * a page the sticky header lies over the top of the footer, and a link it
 * covers in part is a smaller target for that moment — with 12px around
 * it, it still has the 24px of room the rule asks for (axe at every
 * scroll offset near the end of a page, tests/e2e/motion-axe.spec.ts).
 */
const LINK_CLASS =
  "inline-block text-papier decoration-salbei hover:text-papier hover:decoration-current";

/**
 * The footer on Tannengrün (decision 15, session 79; on Nacht until then):
 * the company's word, TANNRIEDER, across the whole width — text, not a
 * picture, in Big Shoulders (decision 16), its size the footer's width
 * divided by the word's width in ems (footer-word: cqi of the @container
 * around it, in a clamp), so it fills the row at every width, stays on
 * one line and moves nothing when the font arrives; under
 * it the pages as large links, the address in Wendelfing with the line of
 * SiteSettings ("… seit 1989"), the phone and the e-mail, the opening
 * hours, and one large link to the request, in one line of its row at
 * every width (footer-ask). Under a thin line the concept
 * note and the legal pages. The band «Erzählen Sie uns von Ihrem Projekt»
 * at the foot of the pages went with it: the footer asks for the project.
 * Text in the colour of paper, the second text Salbei (6:1);
 * focus-ring-light turns the focus ring to paper. The content appears as
 * one block when the end of the page scrolls into view (src/lib/motion.ts);
 * the ground stands.
 */
export function Footer({ company, openingHours, tagline }: FooterProps) {
  const t = useTranslations("Footer");
  const tNavigation = useTranslations("Navigation");
  const tDemo = useTranslations("Demo");
  const tel = telHref(company.phone);
  const address = addressLines(company);
  const contact = address.length > 0 || tagline || tel || company.email;
  const ask = wordWidth(t("request"));

  return (
    <footer className="focus-ring-light bg-tannengruen pt-16 pb-8 text-small text-salbei md:pt-24">
      <Container data-motion="reveal" className="@container">
        {company.logoWord ? (
          <p
            translate="no"
            className="footer-word overflow-x-clip whitespace-nowrap text-papier"
            style={wordWidth(company.logoWord)}
          >
            {company.logoWord}
          </p>
        ) : null}

        <div className="mt-12 grid gap-x-gap gap-y-12 md:mt-20 lg:grid-cols-12">
          <nav aria-labelledby="footer-pages" className="lg:col-span-5">
            <h2 id="footer-pages" className={HEADING_CLASS}>
              {t("pagesHeading")}
            </h2>
            <ul className="mt-4 grid gap-3">
              {MAIN_NAVIGATION.map((item) => (
                <li key={item.href}>
                  <TextLink
                    href={item.href}
                    tone="plain"
                    className={`${LINK_CLASS} text-h3`}
                  >
                    {tNavigation(item.label)}
                  </TextLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="grid content-start gap-x-gap gap-y-10 sm:grid-cols-2 lg:col-span-7">
            {contact ? (
              <div>
                <h2 className={HEADING_CLASS}>{t("contactHeading")}</h2>
                {address.length > 0 ? (
                  <address className="mt-4 text-body text-papier not-italic">
                    {address.map((line, index) => (
                      <Fragment key={line}>
                        {index > 0 ? <br /> : null}
                        {line}
                      </Fragment>
                    ))}
                  </address>
                ) : null}
                {tagline ? (
                  <p className="mt-3 max-w-[24em]">{tagline}</p>
                ) : null}
                {tel && company.phone ? (
                  <p className="mt-6">
                    <TextLink
                      href={tel}
                      tone="plain"
                      className={`${LINK_CLASS} text-tel`}
                    >
                      {company.phone}
                    </TextLink>
                  </p>
                ) : null}
                {company.email ? (
                  <p className="mt-2">
                    <TextLink
                      href={`mailto:${company.email}`}
                      tone="plain"
                      className={LINK_CLASS}
                    >
                      {company.email}
                    </TextLink>
                  </p>
                ) : null}
              </div>
            ) : null}

            {openingHours.length > 0 ? (
              <div>
                <h2 className={HEADING_CLASS}>{t("hoursHeading")}</h2>
                <ul className="mt-4 leading-[1.8] text-papier">
                  {openingHours.map((row) => (
                    <li key={row.id}>
                      {t("hours", { days: row.days, hours: row.hours })}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <p className="@container sm:col-span-2 sm:mt-4">
              <AppLink
                href="/anfrage"
                className={cn(
                  "footer-ask inline-flex items-center gap-4 text-papier no-underline hover:text-papier",
                  ask && "whitespace-nowrap",
                )}
                style={ask}
              >
                <span className="link-line [--link-rest:var(--color-salbei)]">
                  {t("request")}
                </span>
                <ArrowIcon className="h-[0.4em] w-auto" />
              </AppLink>
            </p>
          </div>
        </div>

        <div className="mt-16 flex flex-wrap justify-between gap-4 border-t border-linie-gruen pt-6 text-xs md:mt-24">
          <p>{tDemo("notice")}</p>
          <nav aria-label={t("legalHeading")}>
            <ul className="flex gap-6">
              {LEGAL_NAVIGATION.map((item) => (
                <li key={item.href}>
                  <TextLink
                    href={item.href}
                    tone="plain"
                    className={LINK_CLASS}
                  >
                    {tNavigation(item.label)}
                  </TextLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </Container>
    </footer>
  );
}
