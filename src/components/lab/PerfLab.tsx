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
import {
  LAB_PARAM,
  type LabChoice,
  LENIS_FEEL,
  labChoice,
  writeLab,
} from "@/lib/perf-lab";

/** What the switches without code of their own do: rules for the page. */
const RULES = {
  // The drawings in code: gone from the picture, with their drift.
  drawings: ".visual-frame { visibility: hidden; animation: none !important; }",
  // No layer kept ready for a block that waits to appear.
  layers: "[data-motion], [data-motion] * { will-change: auto !important; }",
} as const;

const LENIS = ["off", ...Object.keys(LENIS_FEEL)] as LabChoice["lenis"][];
const SCENE: LabChoice["scene"][] = ["rest", "once", "off"];
const FLAGS = ["reveal", "hover", "drawings", "layers"] as const;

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
      choice.drawings ? "" : RULES.drawings,
      choice.layers ? "" : RULES.layers,
    ].join("\n");
    if (!rules.trim()) return;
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
            <span className="w-16">Lenis</span>
            {LENIS.map((feel) => (
              <Option
                key={feel}
                label={feel}
                chosen={choice.lenis === feel}
                onChoose={() => choose({ lenis: feel })}
              />
            ))}
          </div>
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
                label="on"
                chosen={choice[flag]}
                onChoose={() => choose({ [flag]: true })}
              />
              <Option
                label="off"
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
