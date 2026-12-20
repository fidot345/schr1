import { useTranslations } from "next-intl";
import { Container } from "@/components/ui/Container";
import { Mass } from "@/components/ui/Mass";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { ListItem } from "@/lib/content";

type ServiceOverviewProps = {
  included: ListItem[];
  materials: ListItem[];
  duration: string | null;
};

function ItemList({ items }: { items: ListItem[] }) {
  return (
    <ul className="mt-5 divide-y divide-linie">
      {items.map((item) => (
        <li key={item.id} className="py-3 first:pt-0">
          {item.text}
        </li>
      ))}
    </ul>
  );
}

/**
 * A service at a glance, BRIEF.md section 2: what is included, the
 * materials and how long it usually takes, on paper (session 77: no pale
 * bands between sections), the parts in a row from md, each title over a
 * dimension line. They follow one another into the window. A part without
 * content is left out, and so is the section when all three are empty.
 */
export function ServiceOverview({
  included,
  materials,
  duration,
}: ServiceOverviewProps) {
  const t = useTranslations("ServicePage");
  if (included.length === 0 && materials.length === 0 && !duration) {
    return null;
  }
  const parts = [
    included.length > 0
      ? {
          key: "included",
          title: t("includedTitle"),
          body: <ItemList items={included} />,
        }
      : null,
    materials.length > 0
      ? {
          key: "materials",
          title: t("materialsTitle"),
          body: <ItemList items={materials} />,
        }
      : null,
    duration
      ? {
          key: "duration",
          title: t("durationTitle"),
          body: <p className="mt-5">{duration}</p>,
        }
      : null,
  ].filter((part) => part !== null);

  return (
    <Section labelledBy="ueberblick-titel">
      <Container>
        <SectionHeading
          id="ueberblick-titel"
          title={t("overviewTitle")}
          link={{ href: "/leistungen", label: t("allServices") }}
          reveal
        />
        <div
          data-motion="stagger"
          className="mt-12 grid gap-x-gap gap-y-12 md:mt-16 md:grid-cols-3"
        >
          {parts.map((part) => (
            <div key={part.key} className="min-w-0">
              <h3 className="grid gap-4 text-h4">
                {part.title}
                <Mass className="max-w-24 text-tannengruen" />
              </h3>
              {part.body}
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}
