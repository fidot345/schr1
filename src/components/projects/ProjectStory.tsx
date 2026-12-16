import { useTranslations } from "next-intl";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { cn } from "@/lib/cn";

type ProjectStoryProps = {
  /** "Die Aufgabe", in paragraphs. */
  challenge: string[];
  /** "Unsere Lösung", in paragraphs. */
  solution: string[];
};

/**
 * "Die Aufgabe" and "Unsere Lösung", BRIEF.md section 2: a Moos band with
 * the two side by side from md, one under the other on the phone. The
 * section is named by both headings. They are h2 in the size of h3: a few
 * lines of text do not need the voice of "Ausgewählte Projekte". The
 * solution is what the page is about, so it opens in the lead size. A part
 * without text is left out, and so is the band when both are empty.
 */
export function ProjectStory({ challenge, solution }: ProjectStoryProps) {
  const t = useTranslations("ProjectPage");
  const parts = [
    {
      id: "aufgabe-titel",
      title: t("challengeTitle"),
      paragraphs: challenge,
      lead: false,
    },
    {
      id: "loesung-titel",
      title: t("solutionTitle"),
      paragraphs: solution,
      lead: true,
    },
  ].filter((part) => part.paragraphs.length > 0);
  if (parts.length === 0) {
    return null;
  }

  return (
    <Section variant="moos" labelledBy={parts.map(({ id }) => id).join(" ")}>
      <Container
        data-motion="stagger"
        className="grid gap-x-12 gap-y-10 md:grid-cols-2"
      >
        {parts.map(({ id, title, paragraphs, lead }) => (
          <div key={id}>
            <h2 id={id} className="font-display text-h3">
              {title}
            </h2>
            {paragraphs.map((paragraph, index) => (
              <p
                key={paragraph}
                className={cn(
                  "mt-4 max-w-[34em]",
                  lead && index === 0 && "text-lead",
                )}
              >
                {paragraph}
              </p>
            ))}
          </div>
        ))}
      </Container>
    </Section>
  );
}
