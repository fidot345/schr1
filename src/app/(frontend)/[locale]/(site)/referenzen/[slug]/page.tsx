import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ProjectFacts } from "@/components/projects/ProjectFacts";
import { ProjectIntro } from "@/components/projects/ProjectIntro";
import { ProjectNeighbors } from "@/components/projects/ProjectNeighbors";
import { ProjectStory } from "@/components/projects/ProjectStory";
import { RequestCta } from "@/components/sections/RequestCta";
import { DetailStrip, type StripItem } from "@/components/ui/DetailStrip";
import { JsonLd } from "@/components/ui/JsonLd";
import { breadcrumbs } from "@/i18n/json-ld";
import { pageMetadata } from "@/i18n/metadata";
import { routing } from "@/i18n/routing";
import { getProject, getProjects } from "@/lib/content";
import { detailCropsOf, detailPhotoFor, photoFor } from "@/lib/photos";
import type { VisualMotif } from "@/lib/visuals";

type PageProps = {
  params: Promise<{ locale: string; slug: string }>;
};

/**
 * Every project in both languages, with the slug of that language:
 * /referenzen/wohnkueche-in-eiche and /en/projects/open-plan-kitchen-in-oak.
 * A project added later is built on its first visit; an unknown slug
 * gives 404.
 */
export async function generateStaticParams({
  params,
}: {
  params: { locale: string };
}) {
  const { locale } = params;
  if (!hasLocale(routing.locales, locale)) {
    return [];
  }
  const projects = await getProjects(locale);
  return projects.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) {
    return {};
  }
  const project = await getProject(locale, slug);
  if (!project) {
    // The 404 title of not-found.tsx, also once the browser has the page.
    notFound();
  }

  return {
    // An SEO title from the admin panel names the company itself, as on the
    // home page; otherwise the project title goes through the template.
    title: project.meta.title
      ? { absolute: project.meta.title }
      : project.title,
    // Without one from the admin panel, the first paragraph of the task.
    description: project.meta.description ?? project.challenge[0],
    ...(await pageMetadata(locale, (code) => ({
      pathname: "/referenzen/[slug]",
      params: { slug: project.slugs[code] },
    }))),
  };
}

/**
 * A project, BRIEF.md section 2: the title with the facts and the cover,
 * "Die Aufgabe" and "Unsere Lösung", the projects before and after it and
 * the request button. No photo section: the cover is drawn in code, and a
 * gallery of drawings would repeat the cards (docs/css-visuals-analysis.md, 2.4).
 */
/**
 * The strip of details of a project (session 77, B3): two close crops of
 * its own photo and one of the detail photos (the old door for the doors
 * of the Altbau, oak close for the rest).
 */
function projectStrip(visual: VisualMotif | null): StripItem[] {
  const own = photoFor("project", visual);
  const crops = own
    ? detailCropsOf(own).map((crop) => ({ photo: own, crop }))
    : [];
  return [...crops, { photo: detailPhotoFor(visual) }];
}

export default async function ProjectPage({ params }: PageProps) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  const [project, t] = await Promise.all([
    getProject(locale, slug),
    getTranslations({ locale, namespace: "ProjectPage" }),
  ]);
  if (!project) {
    notFound();
  }
  const trail = await breadcrumbs(locale, "/referenzen", {
    name: project.title,
    href: { pathname: "/referenzen/[slug]", params: { slug } },
  });

  return (
    <>
      <JsonLd data={trail} />
      <ProjectIntro
        title={project.title}
        facts={project.facts}
        service={project.service}
        visual={project.visual}
      />
      <ProjectStory challenge={project.challenge} solution={project.solution} />
      <ProjectFacts facts={project.facts} />
      <DetailStrip items={projectStrip(project.visual)} />
      <ProjectNeighbors previous={project.previous} next={project.next} />
      <RequestCta link={{ href: "/referenzen", label: t("allProjects") }} />
    </>
  );
}
