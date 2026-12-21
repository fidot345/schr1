import { useTranslations } from "next-intl";
import { Mass } from "@/components/ui/Mass";
import { PageIntro } from "@/components/ui/PageIntro";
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
 * working hours, pay), each value over a dimension line; under them hands
 * marking a board across the window (photo 3, by block: docs/photos.md;
 * decision 15). The pay is
 * left out when the job has none to show. The title is set word by word
 * in boxes as wide as the display font makes each word, like every other
 * first screen (PageIntro, SizedWords; session 81): with a font that came
 * late, "(m/w/d)" moved sideways behind a title set as running text. The
 * box keeps "(m/w/d)" whole, so Firefox does not break it after a slash.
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
      lead={intro}
      photo={blockPhoto("job")}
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
