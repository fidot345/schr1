import { useTranslations } from "next-intl";
import { PageIntro } from "@/components/ui/PageIntro";
import { TextLink } from "@/components/ui/TextLink";
import type { ProjectDetail } from "@/lib/content";
import { photoFor } from "@/lib/photos";

type ProjectIntroProps = Pick<
  ProjectDetail,
  "title" | "facts" | "service" | "visual"
>;

/**
 * The top of a project page, BRIEF.md section 2, the first page of a short
 * story (session 77, B3): the kind of object and the year above the title,
 * the project's photograph beside it from lg (its `visual` key), and the
 * way to the service it belongs to. The facts follow the story
 * (ProjectFacts).
 */
export function ProjectIntro({
  title,
  facts,
  service,
  visual,
}: ProjectIntroProps) {
  const t = useTranslations("ProjectPage");
  const photo = photoFor("project", visual);
  const upright = photo !== null && photo.height > photo.width;

  return (
    <PageIntro
      id="referenz-titel"
      title={title}
      kicker={t("kicker", {
        objectType: facts.objectType,
        year: String(facts.year),
      })}
      photo={photo}
      photoClassName={upright ? "aspect-4/5" : "aspect-3/2 lg:aspect-4/5"}
    >
      {service ? (
        <p className="text-schiefer">
          {t("service")}:{" "}
          <TextLink
            href={{
              pathname: "/leistungen/[slug]",
              params: { slug: service.slug },
            }}
          >
            {service.title}
          </TextLink>
        </p>
      ) : null}
    </PageIntro>
  );
}
