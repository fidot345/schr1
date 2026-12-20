import { useTranslations } from "next-intl";
import { Container } from "@/components/ui/Container";
import { Mass } from "@/components/ui/Mass";
import type { ProjectFacts as Facts } from "@/lib/content";

/**
 * The facts of a project after its story (session 77, B3): object, year,
 * duration and material in a row from lg, each value over a dimension
 * line — the look's signature detail, as under the projects of the home
 * page. They follow one another into the window.
 */
export function ProjectFacts({ facts }: { facts: Facts }) {
  const t = useTranslations("ProjectPage");
  const rows = [
    { key: "objectType", label: t("objectType"), value: facts.objectType },
    { key: "year", label: t("year"), value: String(facts.year) },
    { key: "duration", label: t("duration"), value: facts.duration },
    { key: "material", label: t("material"), value: facts.material },
  ];

  return (
    <Container>
      <dl
        data-motion="stagger"
        className="mt-section grid gap-x-gap gap-y-10 border-t border-linie pt-10 sm:grid-cols-2 lg:grid-cols-4"
      >
        {rows.map((row) => (
          <div key={row.key} className="min-w-0">
            <dt className="text-label text-schiefer">{row.label}</dt>
            <dd className="mt-3 grid gap-4 text-h4">
              {row.value}
              <Mass className="max-w-40 text-tannengruen" />
            </dd>
          </div>
        ))}
      </dl>
    </Container>
  );
}
