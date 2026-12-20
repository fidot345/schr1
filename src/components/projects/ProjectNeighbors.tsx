import { useTranslations } from "next-intl";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { ProjectCard as ProjectCardData } from "@/lib/content";
import { ProjectCard } from "./ProjectCard";

type ProjectNeighborsProps = {
  previous: ProjectCardData | null;
  next: ProjectCardData | null;
};

/**
 * "zurück / weiter", BRIEF.md section 2: the projects before and after
 * this one in the admin panel's order, a circle (getProject), as project
 * cards with their photos (session 77), each opening on its own. From md the previous one is on the left and the next one
 * on the right. With only two projects there is one neighbour: its card
 * stands in the middle, as wide as in a pair, so no empty cell is left
 * beside it. Four columns with two per card make that middle. No section
 * when the project is the only one. The way to all projects stands at the
 * right end of its head (until session 79 in the band at the foot of the
 * page, which went with decision 15).
 */
export function ProjectNeighbors({ previous, next }: ProjectNeighborsProps) {
  const t = useTranslations("ProjectPage");
  if (!previous && !next) {
    return null;
  }
  const card =
    previous && next ? "md:col-span-2" : "md:col-span-2 md:col-start-2";

  return (
    <Section labelledBy="weitere-titel">
      <Container>
        <SectionHeading
          id="weitere-titel"
          title={t("moreTitle")}
          link={{ href: "/referenzen", label: t("allProjects") }}
          reveal
        />
        <ul className="mt-10 grid gap-x-gap gap-y-14 md:mt-16 md:grid-cols-4">
          {previous ? (
            <li className={card}>
              <ProjectCard
                project={previous}
                headingLevel="h3"
                label={t("previous")}
              />
            </li>
          ) : null}
          {next ? (
            <li className={card}>
              <ProjectCard project={next} headingLevel="h3" label={t("next")} />
            </li>
          ) : null}
        </ul>
      </Container>
    </Section>
  );
}
