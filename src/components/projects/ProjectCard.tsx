import { useTranslations } from "next-intl";
import { AppLink } from "@/components/ui/AppLink";
import { Mass } from "@/components/ui/Mass";
import { Photo } from "@/components/ui/Photo";
import { SharedPhoto } from "@/components/ui/SharedPhoto";
import { cn } from "@/lib/cn";
import type { ProjectCard as ProjectCardData } from "@/lib/content";
import { photoFor } from "@/lib/photos";
import { projectPhotoName } from "@/lib/view-transitions";

type ProjectCardProps = {
  project: ProjectCardData;
  /** The level of the title under the heading around the cards. */
  headingLevel: "h2" | "h3";
  /** A line above the title, "Nächste Referenz". */
  label?: string;
  /** From md the photo on the left and the text beside it, for a card alone in its row. */
  wide?: boolean;
  /** The shape of the photo's frame; 3:2 by default. */
  shape?: string;
  /** The widths the photo takes. */
  sizes?: string;
  /** The page's first photo: fetched at once, never lazily (rule 5). */
  first?: boolean;
  /**
   * The photo flows into the first screen of the project when the card is
   * followed (the list of /referenzen, decision 15; SharedPhoto).
   */
  flows?: boolean;
};

/**
 * A project card in «Werkstatt im Licht» (session 77), as on the home
 * page: a photograph (the project's `visual` key, src/lib/photos.ts), the
 * title and the line of facts over a dimension line; the whole card is the
 * link to the project, and the card opens once as it comes into the window
 * (the photo from the bottom, the text after it). The photo says what it
 * shows; the heading names the project. A wide card has the whole row:
 * from md the photo takes the left half and the text the right one.
 */
export function ProjectCard({
  project,
  headingLevel: Heading,
  label,
  wide = false,
  shape = "aspect-3/2",
  sizes = "(min-width: 64rem) 33vw, (min-width: 48rem) 50vw, 100vw",
  first = false,
  flows = false,
}: ProjectCardProps) {
  const t = useTranslations("ProjectCard");
  const photo = photoFor("project", project.visual);

  return (
    <AppLink
      href={{
        pathname: "/referenzen/[slug]",
        params: { slug: project.slug },
      }}
      data-motion="open"
      className={cn(
        "grid content-start gap-5 text-graphit no-underline hover:text-graphit",
        wide && "md:grid-cols-2 md:items-center md:gap-x-gap",
      )}
    >
      {photo ? (
        <SharedPhoto name={flows ? projectPhotoName(project.slug) : undefined}>
          <Photo
            photo={photo}
            sizes={wide ? "(min-width: 48rem) 50vw, 100vw" : sizes}
            className={shape}
            first={first}
          />
        </SharedPhoto>
      ) : null}
      <div data-follows="">
        {label ? (
          <p className="mb-2 text-label text-schiefer">{label}</p>
        ) : null}
        <Heading className="text-h3">
          <span className="link-line [--link-rest:transparent]">
            {project.title}
          </span>
        </Heading>
        <p className="mt-3 grid gap-2.5 text-small text-schiefer">
          {t("meta", { objectType: project.objectType, year: project.year })}
          <Mass className="max-w-44 text-tannengruen" />
        </p>
      </div>
    </AppLink>
  );
}
