import { useTranslations } from "next-intl";
import { Container } from "@/components/ui/Container";
import { Mass } from "@/components/ui/Mass";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { TestimonialItem } from "@/lib/content";

type TestimonialsProps = {
  /** The first testimonials of the admin panel, without quotation marks. */
  testimonials: TestimonialItem[];
};

/**
 * "Was Kunden sagen": the quotes in a row, each under a thin line, with
 * who said it after a short dimension line. The quotation marks come from
 * messages, so each language has its own. From lg as many columns as
 * quotes; below lg one under the other, so none stands alone in a row. No
 * section without testimonials.
 */
export function Testimonials({ testimonials }: TestimonialsProps) {
  const t = useTranslations("HomePage");
  if (testimonials.length === 0) {
    return null;
  }

  return (
    <Section labelledBy="stimmen-titel">
      <Container>
        <SectionHeading
          id="stimmen-titel"
          title={t("testimonialsTitle")}
          reveal
        />
        <div
          data-motion="stagger"
          className="mt-10 grid gap-x-gap gap-y-12 md:mt-16 lg:grid-cols-3 xl:mt-20"
        >
          {testimonials.map((item) => (
            <figure key={item.id} className="border-t border-linie pt-8">
              <blockquote>
                <p className="text-lead text-pretty">
                  {t("quote", { text: item.quote })}
                </p>
              </blockquote>
              <figcaption className="mt-6 flex items-center gap-4 text-small text-schiefer">
                <Mass className="w-10 flex-none text-tannengruen" />
                {item.author}
              </figcaption>
            </figure>
          ))}
        </div>
      </Container>
    </Section>
  );
}
