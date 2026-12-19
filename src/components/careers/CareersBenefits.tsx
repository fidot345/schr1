import { useTranslations } from "next-intl";
import { Container } from "@/components/ui/Container";
import { Mass } from "@/components/ui/Mass";
import { Photo } from "@/components/ui/Photo";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { ListItem } from "@/lib/content";
import { blockPhoto } from "@/lib/photos";

type CareersBenefitsProps = {
  /** Why it is good to work here, from the "Karriere" block in Payload. */
  benefits: ListItem[];
};

/**
 * Why it is good to work here, BRIEF.md section 2, as the dark band of the
 * workshop (`<concept>`, session 77): the title, the wall of tools across
 * the whole window (photo 18, by block) and the lines in two columns from
 * md, each over a dimension line. Without lines the band shows the
 * workshop alone under its title.
 */
export function CareersBenefits({ benefits }: CareersBenefitsProps) {
  const t = useTranslations("CareersPage");

  return (
    <Section variant="dark" labelledBy="vorteile-titel">
      <Container>
        <SectionHeading
          id="vorteile-titel"
          title={t("benefitsTitle")}
          dark
          reveal
        />
      </Container>
      <Photo
        photo={blockPhoto("careersWorkshop")}
        sizes="100vw"
        className="mt-10 h-80 sm:h-112 md:mt-16 lg:h-160 xl:mt-20 2xl:h-184"
        opens
        dark
        drift
      />
      {benefits.length > 0 ? (
        <Container>
          <ul
            data-motion="stagger"
            className="mt-12 grid gap-x-gap gap-y-10 md:mt-20 md:grid-cols-2"
          >
            {benefits.map((benefit) => (
              <li key={benefit.id} className="grid gap-5">
                <Mass className="max-w-32 text-stein" />
                <p className="max-w-[30em] text-lead">{benefit.text}</p>
              </li>
            ))}
          </ul>
        </Container>
      ) : null}
    </Section>
  );
}
