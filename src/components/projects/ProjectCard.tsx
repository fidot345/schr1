import { useTranslations } from "next-intl";
import { AppLink } from "@/components/ui/AppLink";
import { CodeVisual } from "@/components/ui/CodeVisual";
import { cn } from "@/lib/cn";
import type { ProjectCard as ProjectCardData } from "@/lib/content";

type ProjectCardProps = {
  project: ProjectCardData;
  /** The level of the title under the heading around the cards. */
  headingLevel: "h2" | "h3";
  /** A line above the title, "Nächste Referenz". */
  label?: string;
  /** From md the picture on the left and the text beside it, for a card alone in its row. */
  wide?: boolean;
};

/**
 * A small project card of "Ausgewählte Projekte" (01e): a 4:3 picture
 * drawn in code, the title and the line of facts; the whole card is the
 * link to the project. The picture is decorative: the card's heading names
 * the project, and the link keeps a short name. A wide card has the whole
 * row: from md the picture takes the left half and the text the right one,
 * with the title a step larger.
 */
export function ProjectCard({
  project,
  headingLevel: Heading,
  label,
  wide = false,
}: ProjectCardProps) {
  const t = useTranslations("ProjectCard");

  return (
    <AppLink
      href={{
        pathname: "/referenzen/[slug]",
        params: { slug: project.slug },
      }}
      className={cn(
        "group flex flex-col gap-4 text-graphit no-underline",
        wide && "md:grid md:grid-cols-2 md:items-center md:gap-12",
      )}
    >
      <CodeVisual
        motif={project.visual}
        frameClassName="aspect-4/3"
        decorative
      />
      <div>
        {label ? (
          <p className="mb-1.5 text-small text-schiefer">{label}</p>
        ) : null}
        <Heading
          className={cn(
            "soft-colors font-display group-hover:text-tannengruen-dunkel group-hover:underline",
            wide ? "text-h3" : "text-h4",
          )}
        >
          {project.title}
        </Heading>
        <p className="mt-1.5 text-small text-schiefer">
          {t("meta", { objectType: project.objectType, year: project.year })}
        </p>
      </div>
    </AppLink>
  );
}
