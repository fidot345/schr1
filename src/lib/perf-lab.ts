/*
 * The switches of the smoothness lab (session 76): a local build made with
 * PERF_LAB=true shows a small panel that turns parts of the site off, one by
 * one, so an eye can judge what a measurement cannot. The choice lives in
 * the address (?lab=reveal-off.layers-off), so a page can be opened with it.
 * Lenis and its switches left with Lenis (decision 12, session 77), the
 * drawings in code with the drawings (decision 13, session 78). The hold on
 * hover left in session 78 and came back with its switch in session 79
 * (decision 14).
 *
 * It is not part of the site. next.config.ts writes the variable into the
 * build as "true" only for a build made with PERF_LAB=true away from Vercel
 * (labEnabled), and as "" otherwise: there `labChoice` is the first line of
 * its body, the code behind it is cut out, the panel is not built at all
 * (the layout asks for it only in a lab build), and no address changes
 * anything. tests/unit/perf-lab.test.ts and tests/e2e/perf-lab.spec.ts hold
 * that.
 */

/** Whether a build with this environment carries the lab. */
export function labEnabled(env: Record<string, string | undefined>): boolean {
  // Vercel sets VERCEL=1 on every build it makes, previews included.
  return env.PERF_LAB?.trim() === "true" && !env.VERCEL;
}

export type LabChoice = {
  /** Blocks appear as they scroll into view (src/lib/reveal.ts). */
  reveal: boolean;
  /** No hover while the wheel glides the page (src/lib/glide.ts). */
  hover: boolean;
  /**
   * The 3D scene: "rest" builds it only while the page stands (session
   * 76), "once" as soon as the visitor heads for it (as before), "off"
   * leaves the picture.
   */
  scene: "rest" | "once" | "off";
  /** will-change on the blocks that wait to appear. */
  layers: boolean;
  /**
   * On, a photograph appears as it comes into the window, by its opacity
   * in 300 ms, as session 80 built it (decision 16). Off, it stands there
   * without appearing — the site's way since the measurement of session
   * 81 (decision 17: the fade was worse in the first pass down in four
   * rounds of four).
   */
  photos: boolean;
};

export const LAB_DEFAULTS: LabChoice = {
  reveal: true,
  hover: true,
  scene: "rest",
  layers: true,
  photos: false,
};

/** The name of the choice in the address. */
export const LAB_PARAM = "lab";

const SWITCHES = ["reveal", "hover", "layers", "photos"] as const;

/**
 * The choice an address carries: ?lab=reveal-off.layers-off.scene-once.
 * What it does not name stays as the site has it; what it names wrongly,
 * too.
 */
export function readLab(search: string): LabChoice {
  const choice = { ...LAB_DEFAULTS };
  const value = new URLSearchParams(search).get(LAB_PARAM);
  if (!value) return choice;
  for (const part of value.split(".")) {
    const cut = part.indexOf("-");
    const name = part.slice(0, cut);
    const to = part.slice(cut + 1);
    if (name === "scene" && ["rest", "once", "off"].includes(to)) {
      choice.scene = to as LabChoice["scene"];
    } else {
      const flag = SWITCHES.find((key) => key === name);
      if (flag && (to === "on" || to === "off")) choice[flag] = to === "on";
    }
  }
  return choice;
}

/** The value of ?lab= for a choice: only what differs from the site. */
export function writeLab(choice: LabChoice): string {
  const parts: string[] = [];
  if (choice.scene !== LAB_DEFAULTS.scene) parts.push(`scene-${choice.scene}`);
  for (const flag of SWITCHES) {
    if (choice[flag] !== LAB_DEFAULTS[flag]) {
      parts.push(`${flag}-${choice[flag] ? "on" : "off"}`);
    }
  }
  return parts.join(".");
}

let opened: LabChoice | undefined;

/**
 * The choice the page was opened with: read from its address once, so
 * every part of the page works from the same one, also after a link has
 * taken the visitor to another page. Outside a lab build, and on the
 * server, the site as it is.
 */
export function labChoice(): LabChoice {
  if (process.env.PERF_LAB !== "true") return LAB_DEFAULTS;
  if (typeof window === "undefined") return LAB_DEFAULTS;
  opened ??= readLab(window.location.search);
  return opened;
}
