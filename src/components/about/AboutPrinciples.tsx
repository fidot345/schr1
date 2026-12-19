import { useTranslations } from "next-intl";
import { Container } from "@/components/ui/Container";
import { Mass } from "@/components/ui/Mass";
import { Photo } from "@/components/ui/Photo";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { TitledText } from "@/lib/content";
import { blockPhoto } from "@/lib/photos";

type AboutPrinciplesProps = {
  /** "So arbeiten wir" of the "Über uns" block in Payload, up to three. */
  principles: TitledText[];
};

/**
 * The workshop as the dark band of /ueber-uns (`<concept>`, session 77):
 * "So arbeiten wir", the workshop across the whole window (photo 19, by
 * block), then the principles in a row, each over a dimension line with a
 * heading and a line of text. No numbers: the principles have no order
 * (BRIEF.md section 3, "Чего избегаем"). Without principles the band shows
 * the workshop alone, named for what it shows: "Unsere Werkstatt" (the
 * seed has no texts for the principles yet).
 */
export function AboutPrinciples({ principles }: AboutPrinciplesProps) {
  const t = useTranslations("AboutPage");

  return (
    <Section variant="dark" labelledBy="grundsaetze-titel">
      <Container>
        <SectionHeading
          id="grundsaetze-titel"
          title={t(principles.length > 0 ? "principlesTitle" : "workshopTitle")}
          dark
          reveal
        />
      </Container>
      <Photo
        photo={blockPhoto("aboutWorkshop")}
        sizes="100vw"
        className="mt-10 h-80 sm:h-112 md:mt-16 lg:h-160 xl:mt-20 2xl:h-184"
        opens
        dark
        drift
      />
      {principles.length > 0 ? (
        <Container>
          <ul
            data-motion="stagger"
            className="mt-12 grid gap-x-gap gap-y-12 md:mt-20 md:grid-cols-3"
          >
            {principles.map((principle) => (
              <li key={principle.id}>
                <Mass className="mb-6 block max-w-32 text-stein" />
                <h3 className="text-h3">{principle.title}</h3>
                <p className="mt-3 max-w-[34ch] text-small text-stein">
                  {principle.text}
                </p>
              </li>
            ))}
          </ul>
        </Container>
      ) : null}
    </Section>
  );
}
