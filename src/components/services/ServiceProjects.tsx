import { useTranslations } from "next-intl";
import { ProjectCard } from "@/components/projects/ProjectCard";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { cn } from "@/lib/cn";
import type { ProjectCard as ProjectCardData } from "@/lib/content";

type ServiceProjectsProps = {
  projects: ProjectCardData[];
};

/**
 * Projects of this service from "Referenzen", BRIEF.md section 2. The
 * cards are the small ones of "Ausgewählte Projekte" (01e): a picture
 * drawn in code, the title and the line of facts; the whole card is the
 * link. The row is always full: one project is a wide card, two stand in
 * two columns, more of them up to three in a row. No section when the
 * service has no projects yet.
 */
export function ServiceProjects({ projects }: ServiceProjectsProps) {
  const t = useTranslations("ServicePage");
  if (projects.length === 0) {
    return null;
  }
  const single = projects.length === 1;

  return (
    <Section labelledBy="referenzen-titel">
      <Container>
        <SectionHeading
          id="referenzen-titel"
          title={t("projectsTitle")}
          link={{ href: "/referenzen", label: t("allProjects") }}
          reveal
        />
        <ul
          data-motion="stagger"
          className={cn(
            "mt-10 grid gap-8",
            !single && "md:grid-cols-2",
            projects.length > 2 && "lg:grid-cols-3",
          )}
        >
          {projects.map((project) => (
            <li key={project.id}>
              <ProjectCard project={project} headingLevel="h3" wide={single} />
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
}
