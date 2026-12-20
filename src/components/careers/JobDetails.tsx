import { useTranslations } from "next-intl";
import { Container } from "@/components/ui/Container";
import { Mass } from "@/components/ui/Mass";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { JobDetail, ListItem } from "@/lib/content";

type JobDetailsProps = Pick<JobDetail, "tasks" | "requirements" | "benefits">;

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
 * What the job involves, BRIEF.md section 2: tasks, what is expected and
 * what the workshop gives, on paper (session 77: no pale bands) with the
 * lists in a row, like "Auf einen Blick" on a service page, each title over
 * a dimension line; a list without items is left out, and so is the
 * section when all three are empty.
 */
export function JobDetails({ tasks, requirements, benefits }: JobDetailsProps) {
  const t = useTranslations("JobPage");
  const lists = [
    { key: "tasks", title: t("tasksTitle"), items: tasks },
    { key: "requirements", title: t("requirementsTitle"), items: requirements },
    { key: "benefits", title: t("benefitsTitle"), items: benefits },
  ].filter((list) => list.items.length > 0);
  if (lists.length === 0) {
    return null;
  }

  return (
    <Section labelledBy="details-titel">
      <Container>
        <SectionHeading id="details-titel" title={t("detailsTitle")} reveal />
        <div
          data-motion="stagger"
          className="mt-12 grid gap-x-gap gap-y-12 md:mt-16 md:grid-cols-3"
        >
          {lists.map((list) => (
            <div key={list.key} className="min-w-0">
              <h3 className="grid gap-4 text-h4">
                {list.title}
                <Mass className="max-w-24 text-tannengruen" />
              </h3>
              <ItemList items={list.items} />
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}
