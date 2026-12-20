import { useTranslations } from "next-intl";
import { PageIntro } from "@/components/ui/PageIntro";
import { TextLink } from "@/components/ui/TextLink";
import type { ProjectDetail } from "@/lib/content";
import { photoFor } from "@/lib/photos";
import { projectPhotoName } from "@/lib/view-transitions";

type ProjectIntroProps = Pick<
  ProjectDetail,
  "title" | "facts" | "service" | "visual"
> & {
  /** The slug of the page's language: the name its photo shares with its card. */
  slug: string;
};

/**
 * The top of a project page, BRIEF.md section 2, the first page of a short
 * story (session 77, B3): the way back to the list and the kind of object
 * with the year above the title, the way to the service it belongs to, and
 * under them the project's photograph across the window (its `visual`
 * key; decision 15). The facts follow the story (ProjectFacts).
 *
 * The way back, «← Referenzen» (decision 16, session 80): a link of the
 * site, so the page changes softly and the project's photo flows back into
 * its card of the list — the same name on both (SharedPhoto). A card that
 * is below the first window of the list takes no part: React pairs two
 * photos only when both are in the window, so nothing flies over the edge
 * and the page just changes. The back button of the browser stays without
 * a transition.
 */
export function ProjectIntro({
  title,
  facts,
  service,
  visual,
  slug,
}: ProjectIntroProps) {
  const t = useTranslations("ProjectPage");
  const photo = photoFor("project", visual);

  return (
    <PageIntro
      id="referenz-titel"
      title={title}
      kicker={
        <span className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
          {/* In the ink of the page, the line of facts beside it in grey. */}
          <span className="text-graphit">
            <TextLink
              href="/referenzen"
              arrow="back"
              data-back-link=""
              className="-my-2.5"
            >
              {t("back")}
            </TextLink>
          </span>
          <span>
            {t("kicker", {
              objectType: facts.objectType,
              year: String(facts.year),
            })}
          </span>
        </span>
      }
      photo={photo}
      photoTransition={projectPhotoName(slug)}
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
