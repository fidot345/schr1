import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";

type StepperProps = {
  /** The titles of the steps, in order. */
  steps: readonly string[];
  /** The number of the current step, counting from 1. */
  current: number;
  className?: string;
};

/**
 * The steps of a form above its card, mockup 03: a 4px bar per step with
 * "Schritt 1 von 3" and the title below it. The current step is Tannengrün
 * and bold, the others Linie and Schiefer. The list is named and the current
 * item carries aria-current="step", so the progress is not only a color.
 *
 * On the phone the titles do not fit side by side: the bars stay in one row
 * and only the current step shows its title, across the whole width below
 * them (the items fall away as boxes, max-md:contents). A screen reader
 * still reads all the titles.
 */
export function Stepper({ steps, current, className }: StepperProps) {
  const t = useTranslations("Form.stepper");

  return (
    <ol
      aria-label={t("label")}
      className={cn("grid gap-x-3 md:flex md:flex-wrap md:gap-3", className)}
      style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
    >
      {steps.map((title, index) => {
        const number = index + 1;
        const active = number === current;

        return (
          <li
            key={title}
            aria-current={active ? "step" : undefined}
            className="max-md:contents md:flex-[1_1_160px]"
          >
            <span
              className={cn(
                "row-start-1 block border-t-4",
                active ? "border-tannengruen" : "border-linie",
              )}
            />
            <span
              className={cn(
                "col-span-full row-start-2 block pt-3",
                !active && "text-schiefer max-md:sr-only",
              )}
            >
              <span
                className={cn(
                  "block text-xs",
                  active && "font-medium text-tannengruen",
                )}
              >
                {t("step", { current: number, total: steps.length })}
              </span>
              <span className={cn("block text-ui", active && "font-medium")}>
                {title}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
