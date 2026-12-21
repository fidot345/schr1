import { useTranslations } from "next-intl";
import { Container } from "@/components/ui/Container";
import { PageIntro } from "@/components/ui/PageIntro";
import { Link } from "@/i18n/navigation";
import type {
  ProjectCard as ProjectCardData,
  ServiceCard,
} from "@/lib/content";
import { photoFor } from "@/lib/photos";
import { ProjectCard } from "./ProjectCard";

type ProjectListProps = {
  /** The projects to show: all of them, or those of the chosen service. */
  projects: ProjectCardData[];
  /** The services, one filter option each. */
  services: Pick<ServiceCard, "id" | "title" | "slug">[];
  /** The slug of the chosen service, null for "Alle". */
  selected: string | null;
  /** The query parameter of the filter in this language, "leistung". */
  filterParam: string;
};

/**
 * The top of /referenzen, BRIEF.md section 2, in «Werkstatt im Licht»
 * (session 77): the page title, a short introduction and the filter by
 * service, then the projects as large cards in two columns from md, every
 * second a step lower, each in the shape of its photo (an upright photo
 * stands upright). The filter options are links to the same page with the
 * service in the address, so the list is filtered on the server, with or
 * without JavaScript. They are light tabs, as the menu of the header: a
 * word on a 44px target, the chosen one keeps its line and has
 * aria-current, the others draw it under the mouse (docs/design-audit.md,
 * G9, session 78: five framed buttons as heavy as "Projekt anfragen" took
 * three rows on a phone).
 */
export function ProjectList({
  projects,
  services,
  selected,
  filterParam,
}: ProjectListProps) {
  const t = useTranslations("ProjectsPage");
  const options = [
    { key: "all", label: t("all"), href: "/referenzen" as const, slug: null },
    ...services.map((service) => ({
      key: String(service.id),
      label: service.title,
      href: {
        pathname: "/referenzen" as const,
        query: { [filterParam]: service.slug },
      },
      slug: service.slug,
    })),
  ];

  return (
    <PageIntro
      id="referenzen-titel"
      title={t("title")}
      lead={t("intro")}
      after={
        <Container>
          {projects.length > 0 ? (
            <ul className="mt-12 grid gap-x-gap gap-y-16 md:mt-20 md:grid-cols-2 md:gap-y-24">
              {projects.map((project, index) => {
                const photo = photoFor("project", project.visual);
                const upright = photo !== null && photo.height > photo.width;
                return (
                  <li key={project.id} className="md:even:mt-40">
                    <ProjectCard
                      project={project}
                      headingLevel="h2"
                      shape={upright ? "aspect-4/5" : "aspect-3/2"}
                      sizes="(min-width: 48rem) 45vw, 100vw"
                      // No photo in the first screen above it (rule 5).
                      first={index === 0}
                      flows
                    />
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-12">{t("empty")}</p>
          )}
        </Container>
      }
    >
      <nav aria-label={t("filterLabel")}>
        <ul className="flex flex-wrap gap-x-7 text-label">
          {options.map((option) => {
            const current = option.slug === selected;
            return (
              <li key={option.key}>
                <Link
                  href={option.href}
                  aria-current={current ? "page" : undefined}
                  className="inline-flex min-h-11 items-center text-graphit no-underline hover:text-graphit"
                >
                  <span className="link-line [--link-rest:transparent]">
                    {option.label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </PageIntro>
  );
}
