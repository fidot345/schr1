import { useTranslations } from "next-intl";
import type { AppHref } from "@/components/ui/AppLink";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { TextLink } from "@/components/ui/TextLink";

type RequestCtaProps = {
  /** A quiet way on next to the button, "Alle Leistungen ansehen". */
  link?: { href: AppHref; label: string };
};

/**
 * The request button at the end of a page: a white band with a line on top,
 * like "Sprechen Sie mit uns" (01j). From lg the heading is on the left and
 * the sentence with the button and the optional link on the right, so no
 * half of the band is empty; below lg they stand one under the other, the
 * button as wide as the phone.
 */
export function RequestCta({ link }: RequestCtaProps) {
  const t = useTranslations("RequestCta");

  return (
    <Section variant="line" labelledBy="anfrage-titel">
      <Container
        data-motion="reveal"
        className="grid gap-x-12 gap-y-4 lg:grid-cols-2"
      >
        <h2 id="anfrage-titel" className="font-display text-h2">
          {t("title")}
        </h2>
        <div>
          <p className="max-w-[34em] text-pretty">{t("text")}</p>
          <div className="mt-7 flex flex-col items-start gap-6 md:flex-row md:items-center">
            <ButtonLink href="/anfrage" className="w-full md:w-auto">
              {t("button")}
            </ButtonLink>
            {link ? <TextLink href={link.href}>{link.label}</TextLink> : null}
          </div>
        </div>
      </Container>
    </Section>
  );
}
