import { useTranslations } from "next-intl";
import { Mass } from "@/components/ui/Mass";
import { PageIntro } from "@/components/ui/PageIntro";
import { SlashWords } from "@/components/ui/SlashWords";
import type { JobDetail } from "@/lib/content";
import { blockPhoto } from "@/lib/photos";
import { useJobPay } from "./useJobPay";

type JobIntroProps = Pick<
  JobDetail,
  "title" | "intro" | "employmentType" | "start" | "hours" | "pay"
>;

/**
 * The top of a job page, BRIEF.md section 2, in «Werkstatt im Licht»
 * (session 77): the title, the introduction and the facts (type, start,
 * working hours, pay), each value over a dimension line; beside it from lg
 * hands marking a board (photo 3, by block: docs/photos.md). The pay is
 * left out when the job has none to show. The title keeps "(m/w/d)" whole
 * (SlashWords), so it rises in as one.
 */
export function JobIntro({
  title,
  intro,
  employmentType,
  start,
  hours,
  pay,
}: JobIntroProps) {
  const t = useTranslations("JobPage");
  const tType = useTranslations("EmploymentType");
  const payLabel = useJobPay();
  const rows = [
    {
      key: "employmentType",
      label: t("employmentType"),
      value: tType(employmentType),
    },
    { key: "start", label: t("start"), value: start },
    { key: "hours", label: t("hours"), value: hours },
    { key: "pay", label: t("pay"), value: payLabel(pay) },
  ];

  return (
    <PageIntro
      id="stelle-titel"
      title={title}
      heading={<SlashWords>{title}</SlashWords>}
      lead={intro}
      photo={blockPhoto("job")}
      photoClassName="aspect-4/3 lg:aspect-4/5"
    >
      <dl className="grid gap-x-gap gap-y-6 sm:grid-cols-2">
        {rows.map((row) =>
          row.value ? (
            <div key={row.key} className="min-w-0">
              <dt className="text-label text-schiefer">{row.label}</dt>
              <dd className="mt-2 grid gap-3">
                {row.value}
                <Mass className="max-w-24 text-tannengruen" />
              </dd>
            </div>
          ) : null,
        )}
      </dl>
    </PageIntro>
  );
}
