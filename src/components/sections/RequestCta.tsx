import { useTranslations } from "next-intl";
import type { AppHref } from "@/components/ui/AppLink";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { TextLink } from "@/components/ui/TextLink";
import { Words, wordsLabel } from "@/components/ui/Words";

type RequestCtaProps = {
  /** A quiet way on next to the button, "Alle Leistungen ansehen". */
  link?: { href: AppHref; label: string };
};

/**
 * The request button at the end of a page, on paper under a line: from lg
 * the heading on the left, its lines rising in, and the sentence with the
 * button and the optional link on the right, so no half of the band is
 * empty; below lg they stand one under the other, the button as wide as
 * the phone.
 */
export function RequestCta({ link }: RequestCtaProps) {
  const t = useTranslations("RequestCta");

  return (
    <Section variant="line" labelledBy="anfrage-titel">
      <Container className="grid gap-x-gap gap-y-6 lg:grid-cols-12">
        <h2
          id="anfrage-titel"
          data-motion="lines"
          className="text-h2 lg:col-span-6"
          {...wordsLabel(t("title"))}
        >
          <Words text={t("title")} />
        </h2>
        <div data-motion="reveal" className="lg:col-span-5 lg:col-start-8">
          <p className="max-w-[34em] text-lead text-pretty">{t("text")}</p>
          <div className="mt-8 flex flex-col items-start gap-6 md:flex-row md:items-center">
            <ButtonLink href="/anfrage" arrow className="w-full md:w-auto">
              {t("button")}
            </ButtonLink>
            {link ? <TextLink href={link.href}>{link.label}</TextLink> : null}
          </div>
        </div>
      </Container>
    </Section>
  );
}
