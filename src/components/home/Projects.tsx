import { useTranslations } from "next-intl";
import { AppLink } from "@/components/ui/AppLink";
import { Container } from "@/components/ui/Container";
import { Mass } from "@/components/ui/Mass";
import { Photo } from "@/components/ui/Photo";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { cn } from "@/lib/cn";
import type { FeaturedProject } from "@/lib/content";
import { type Photo as PhotoEntry, photoFor } from "@/lib/photos";

type ProjectsProps = {
  /** The projects chosen in the admin panel. */
  projects: FeaturedProject[];
};

type Placed = {
  project: FeaturedProject;
  photo: PhotoEntry | null;
  /** The card's place in the 12 columns, from md. */
  place: string;
  /** The shape of its frame. */
  shape: string;
  sizes: string;
};

/** Wide, then narrow and a step lower, then wide again and moved in. */
const SLOTS = [
  {
    place: "md:col-span-7 md:col-start-1",
    shape: "aspect-3/2",
    sizes: "(min-width: 48rem) 58vw, 100vw",
  },
  {
    place: "md:col-span-4 md:col-start-9 md:mt-28",
    shape: "aspect-4/5",
    sizes: "(min-width: 48rem) 33vw, 100vw",
  },
  {
    place: "md:col-span-6 md:col-start-3",
    shape: "aspect-3/2",
    sizes: "(min-width: 48rem) 50vw, 100vw",
  },
] as const;

/**
 * The projects in the shape of their photos (Fedor's decision 11: a
 * composition, not a row of equal cards): the first wide photo is the
 * large card, an upright one stands beside it and a step lower, the next
 * wide one below, moved in. Without an upright photo the second project
 * takes the narrow place. More than three chosen projects go on in the
 * same three places.
 */
function compose(projects: FeaturedProject[]): Placed[] {
  const cards = projects.map((project) => ({
    project,
    photo: photoFor("project", project.visual),
  }));
  const uprightAt = cards.findIndex(
    ({ photo }) => photo !== null && photo.height > photo.width,
  );
  const beside = cards[uprightAt >= 0 ? uprightAt : 1];
  const others = cards.filter((card) => card !== beside);
  const ordered = [others[0], beside, ...others.slice(1)].filter(
    (card) => card !== undefined,
  );

  return ordered.map((card, index) => ({
    ...card,
    ...SLOTS[index % SLOTS.length],
  }));
}

/**
 * "Ausgewählte Projekte": the chosen projects as a composition, each a
 * photograph (from the project's `visual` key, src/lib/photos.ts), the
 * title and the line of facts over a dimension line; the whole card is the
 * link. As a card comes into the window its text follows its photo, once
 * (decision 17: the photo stands). The id
 * "projekte" is the target of "Animation überspringen", so the section
 * stays even without projects.
 */
export function Projects({ projects }: ProjectsProps) {
  const t = useTranslations("HomePage");

  return (
    <Section id="projekte" labelledBy="projekte-titel">
      <Container>
        <SectionHeading
          id="projekte-titel"
          title={t("projectsTitle")}
          link={{ href: "/referenzen", label: t("allProjects") }}
          reveal
        />
        {projects.length > 0 ? (
          <div className="mt-10 grid gap-x-gap gap-y-14 md:mt-16 md:grid-cols-12 md:gap-y-24 xl:mt-20">
            {compose(projects).map(
              ({ project, photo, place, shape, sizes }) => (
                <AppLink
                  key={project.id}
                  href={{
                    pathname: "/referenzen/[slug]",
                    params: { slug: project.slug },
                  }}
                  data-motion="open"
                  className={cn(
                    "grid min-w-0 content-start gap-5 text-graphit no-underline hover:text-graphit",
                    place,
                  )}
                >
                  {photo ? (
                    <Photo photo={photo} sizes={sizes} className={shape} />
                  ) : null}
                  <div data-follows="">
                    <h3 className="text-h3">
                      <span className="link-line [--link-rest:transparent]">
                        {project.title}
                      </span>
                    </h3>
                    <p className="mt-3 grid gap-2.5 text-small text-schiefer">
                      {t("projectMeta", {
                        objectType: project.objectType,
                        year: String(project.year),
                        duration: project.duration,
                      })}
                      <Mass className="max-w-44 text-tannengruen" />
                    </p>
                  </div>
                </AppLink>
              ),
            )}
          </div>
        ) : null}
      </Container>
    </Section>
  );
}
