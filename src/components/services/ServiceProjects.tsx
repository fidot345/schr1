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
 * cards have the project's photo (session 77: on a service page "the
 * photo of a matching project", docs/photos.md), the title and the line
 * of facts; the whole card is the link, its text follows its photo on
 * its own (decision 17: the photo stands). The row is always full: one project is a wide card, two stand in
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
          className={cn(
            "mt-10 grid gap-x-gap gap-y-14 md:mt-16",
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
