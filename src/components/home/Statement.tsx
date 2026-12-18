import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Container } from "@/components/ui/Container";
import { TextLink } from "@/components/ui/TextLink";

const em = (chunks: ReactNode) => <em className="serif-italic">{chunks}</em>;

/**
 * The intro statement under the first screen: one sentence, large and
 * light, with a lot of air around it. Its marked words are one of the two
 * places of the serif italic (Fedor's decision 11). Not a heading: the
 * page's sections name themselves.
 */
export function Statement() {
  const t = useTranslations("HomePage");

  return (
    <section aria-label={t("statementLabel")} className="pt-section">
      <Container className="grid gap-10 lg:grid-cols-[2fr_9fr_1fr]">
        <p
          data-motion="reveal"
          className="max-w-[19em] text-statement text-balance lg:col-start-2"
        >
          {t.rich("statement", { em })}
        </p>
        <div data-motion="reveal" className="lg:col-start-2">
          <TextLink href="/ueber-uns" arrow>
            {t("aboutMore")}
          </TextLink>
        </div>
      </Container>
    </section>
  );
}
