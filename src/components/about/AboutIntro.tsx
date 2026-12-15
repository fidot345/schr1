import { useTranslations } from "next-intl";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { TiltVisual } from "@/components/ui/TiltVisual";
import type { VisualMotif } from "@/lib/visuals";

type AboutIntroProps = {
  /** The h1: the title of the "Über uns" block of the home page in Payload. */
  title: string;
  /** The story, in paragraphs, from the same block. */
  story: string[];
  /** The picture drawn in code from the same block; null for none. */
  visual: VisualMotif | null;
};

/**
 * The top of /ueber-uns, BRIEF.md section 2: the story from 1989 to today
 * and under it a line with the mark "Meisterbetrieb", laid out like the top
 * of a service page: from lg the text on the left and the picture on the
 * right, bottom edges level; below lg the picture under the text. The
 * picture is drawn in code (TiltVisual) and stands alone, so it is an
 * image with its caption. Without a motif in the admin panel the text
 * stands alone.
 */
export function AboutIntro({ title, story, visual }: AboutIntroProps) {
  const t = useTranslations("AboutPage");

  return (
    <Section
      labelledBy="ueber-uns-titel"
      topSpace="none"
      className="pt-10 md:pt-14"
    >
      <Container
        data-motion="enter-stagger"
        className="flex flex-col gap-10 lg:flex-row lg:items-end lg:gap-12"
      >
        <div className="min-w-0 lg:flex-[1_1_400px] lg:pb-2">
          <h1 id="ueber-uns-titel" className="font-display text-h1">
            {title}
          </h1>
          {story.map((paragraph, index) => (
            <p
              key={paragraph}
              className={
                index === 0
                  ? "mt-6 max-w-[34em] text-lead"
                  : "mt-4 max-w-[34em] text-lead"
              }
            >
              {paragraph}
            </p>
          ))}
          <p className="mt-10 border-t border-linie pt-6 text-ui font-bold">
            {t("master")}
          </p>
        </div>
        {visual ? (
          <div className="min-w-0 lg:flex-[1.4_1_520px]">
            <TiltVisual
              motif={visual}
              frameClassName="aspect-4/5 md:aspect-3/2"
            />
          </div>
        ) : null}
      </Container>
    </Section>
  );
}
