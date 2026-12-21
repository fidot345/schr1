"use client";

/*
 * Client component: the panel of the smoothness lab (src/lib/perf-lab.ts).
 * Only a local build made with PERF_LAB=true has it: the layout asks for
 * this file inside a condition that every other build cuts out. Not part
 * of the site, so its few words are not in messages/: a tool for the one
 * who tunes the scroll.
 */

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LAB_PARAM, type LabChoice, labChoice, writeLab } from "@/lib/perf-lab";

/** What the switches without code of their own do: rules for the page. */
const RULES = {
  // No layer kept ready for a block that waits to appear (switch off).
  layers: "[data-motion], [data-motion] * { will-change: auto !important; }",
  // The fade of a photograph as session 80 built it, opacity alone in
  // --motion-open (switch on). On the site a photo stands (decision 17).
  photos: `@keyframes motion-open { from { opacity: 0; } }
@media screen and (prefers-reduced-motion: no-preference) {
  [data-motion="open"][data-motion-state="waiting"] .photo-clip { opacity: 0; }
  [data-motion="open"][data-motion-soon] .photo-clip { will-change: opacity; }
  [data-motion="open"][data-motion-state="appearing"] .photo-clip { animation: motion-open var(--motion-open) ease-out calc(var(--motion-index, 0) * var(--motion-delay)) backwards; }
  [data-motion-state]:is(:focus-visible, :has(:focus-visible)) .photo-clip { opacity: 1; animation: none; }
}`,
} as const;

const SCENE: LabChoice["scene"][] = ["rest", "once", "off"];
const FLAGS = ["reveal", "hover", "layers", "photos"] as const;

/** What the two sides of a switch are called, where "on" and "off" say too little. */
const SIDES: Partial<Record<(typeof FLAGS)[number], [string, string]>> = {
  photos: ["fade", "none"],
};

/** The address of this page with `choice` in it. */
function addressOf(choice: LabChoice): string {
  const address = new URL(window.location.href);
  const value = writeLab(choice);
  if (value) address.searchParams.set(LAB_PARAM, value);
  else address.searchParams.delete(LAB_PARAM);
  return address.href;
}

type OptionProps = {
  label: string;
  chosen: boolean;
  onChoose: () => void;
};

function Option({ label, chosen, onChoose }: OptionProps) {
  return (
    <button
      type="button"
      aria-pressed={chosen}
      onClick={onChoose}
      className={
        chosen
          ? "rounded border border-graphit bg-graphit px-2 py-1 text-weiss"
          : "rounded border border-feldrand px-2 py-1 text-graphit"
      }
    >
      {label}
    </button>
  );
}

/**
 * The panel in the corner. The choice is the one the page was opened with
 * (labChoice); a switch opens the page anew with the new choice in its
 * address, so every part starts from it as it would for a visitor. A link
 * to another page keeps the choice (the parts stay as they are); the
 * address gets it back, so a reload keeps it too. The panel comes with
 * the browser: the server does not know the address's choice.
 */
export function PerfLab() {
  const [choice, setChoice] = useState<LabChoice | null>(null);
  const [open, setOpen] = useState(true);
  useEffect(() => setChoice(labChoice()), []);

  const pathname = usePathname();
  // biome-ignore lint/correctness/useExhaustiveDependencies: the address is written anew after every change of page.
  useEffect(() => {
    if (!choice) return;
    const address = addressOf(choice);
    if (address !== window.location.href) {
      // No state of our own: Next then keeps its own and tells its router
      // the new address. Given Next's state back, the router would not
      // hear of it and would write the address without the choice again.
      window.history.replaceState(null, "", address);
    }
  }, [choice, pathname]);

  useEffect(() => {
    if (!choice) return;
    const rules = [
      choice.layers ? "" : RULES.layers,
      choice.photos ? RULES.photos : "",
    ]
      .filter(Boolean)
      .join("\n");
    if (!rules) return;
    const style = document.createElement("style");
    style.textContent = rules;
    document.head.append(style);
    return () => style.remove();
  }, [choice]);

  if (!choice) return null;

  const choose = (next: Partial<LabChoice>) => {
    window.location.assign(addressOf({ ...choice, ...next }));
  };

  return (
    <aside
      data-perf-lab=""
      aria-label="Smoothness lab"
      className="fixed bottom-2 left-2 z-50 max-w-80 rounded border border-feldrand bg-weiss p-2 text-graphit text-xs"
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="font-medium"
      >
        lab: {writeLab(choice) || "the site as it is"}
      </button>
      {open ? (
        <div className="mt-2 flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-1">
            <span className="w-16">3D scene</span>
            {SCENE.map((scene) => (
              <Option
                key={scene}
                label={scene}
                chosen={choice.scene === scene}
                onChoose={() => choose({ scene })}
              />
            ))}
          </div>
          {FLAGS.map((flag) => (
            <div key={flag} className="flex flex-wrap items-center gap-1">
              <span className="w-16">{flag}</span>
              <Option
                label={SIDES[flag]?.[0] ?? "on"}
                chosen={choice[flag]}
                onChoose={() => choose({ [flag]: true })}
              />
              <Option
                label={SIDES[flag]?.[1] ?? "off"}
                chosen={!choice[flag]}
                onChoose={() => choose({ [flag]: false })}
              />
            </div>
          ))}
        </div>
      ) : null}
    </aside>
  );
}
