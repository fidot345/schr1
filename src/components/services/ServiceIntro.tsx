import { useTranslations } from "next-intl";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { TiltVisual } from "@/components/ui/TiltVisual";
import type { ProjectType } from "@/lib/request-schema";
import type { VisualMotif } from "@/lib/visuals";

type ServiceIntroProps = {
  title: string;
  /** The paragraphs of the introduction. */
  intro: string[];
  /** The service's picture drawn in code; null for an empty frame. */
  visual: VisualMotif | null;
  /** The kind of work the request form starts with (?typ=); null for none. */
  requestType: ProjectType | null;
};

/**
 * The top of a service page, BRIEF.md section 2, laid out like the home
 * page's first screen (01b): from lg the text on the left and the picture
 * on the right, bottom edges level; below lg one column with the text first.
 * The picture is drawn in code and tilts a little under the mouse
 * (TiltVisual), 4:5 on the phone and 3:2 from md (BRIEF.md section 3); it
 * stands alone, so it is an image with its caption. The request button opens the form with this service's kind of
 * work chosen.
 */
export function ServiceIntro({
  title,
  intro,
  visual,
  requestType,
}: ServiceIntroProps) {
  const t = useTranslations("ServicePage");

  return (
    <Section
      labelledBy="leistung-titel"
      topSpace="none"
      className="pt-10 md:pt-14"
    >
      <Container
        data-motion="enter-stagger"
        className="flex flex-col gap-10 lg:flex-row lg:items-end lg:gap-12"
      >
        <div className="min-w-0 max-w-135 lg:flex-[1_1_400px] lg:pb-2">
          <h1 id="leistung-titel" className="font-display text-h1">
            {title}
          </h1>
          {intro.map((paragraph, index) => (
            <p
              key={paragraph}
              className={index === 0 ? "mt-6 text-lead" : "mt-4"}
            >
              {paragraph}
            </p>
          ))}
          <ButtonLink
            href={
              requestType
                ? { pathname: "/anfrage", query: { typ: requestType } }
                : "/anfrage"
            }
            className="mt-9 w-full md:w-auto"
          >
            {t("requestCta")}
          </ButtonLink>
        </div>
        <div className="min-w-0 lg:flex-[1.4_1_520px]">
          <TiltVisual
            motif={visual}
            frameClassName="aspect-4/5 md:aspect-3/2"
          />
        </div>
      </Container>
    </Section>
  );
}
