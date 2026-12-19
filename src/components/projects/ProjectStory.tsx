import { useTranslations } from "next-intl";
import { Container } from "@/components/ui/Container";
import { Mass } from "@/components/ui/Mass";
import { Section } from "@/components/ui/Section";
import { Words, wordsLabel } from "@/components/ui/Words";
import { cn } from "@/lib/cn";

type ProjectStoryProps = {
  /** "Die Aufgabe", in paragraphs. */
  challenge: string[];
  /** "Unsere Lösung", in paragraphs. */
  solution: string[];
};

/**
 * "Die Aufgabe" and "Unsere Lösung", BRIEF.md section 2: the story of the
 * project, told like a magazine (session 77): the task on the left, the
 * solution further right and a step lower from lg, each under its number
 * on a dimension line, on paper. The section is named by both headings;
 * their lines rise in from behind the mask. The solution is what the page
 * is about, so it opens in the lead size. A part without text is left
 * out, and so is the section when both are empty.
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
    <Section labelledBy={parts.map(({ id }) => id).join(" ")}>
      <Container className="grid gap-x-gap gap-y-16 lg:grid-cols-12">
        {parts.map(({ id, title, paragraphs, lead }, index) => (
          <div
            key={id}
            className={cn(
              "min-w-0",
              index === 0
                ? "lg:col-span-5"
                : "lg:col-span-6 lg:col-start-7 lg:mt-32",
            )}
          >
            <p className="mb-5 flex items-center gap-4 text-label text-schiefer tabular-nums">
              {String(index + 1).padStart(2, "0")}
              <Mass className="max-w-24 flex-1" />
            </p>
            <h2
              id={id}
              data-motion="lines"
              className="text-h2"
              {...wordsLabel(title)}
            >
              <Words text={title} />
            </h2>
            <div data-motion="reveal" className="mt-6 grid max-w-[34em] gap-4">
              {paragraphs.map((paragraph, at) => (
                <p
                  key={paragraph}
                  className={cn(lead && at === 0 && "text-lead")}
                >
                  {paragraph}
                </p>
              ))}
            </div>
          </div>
        ))}
      </Container>
    </Section>
  );
}
