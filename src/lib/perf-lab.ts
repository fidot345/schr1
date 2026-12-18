/*
 * The switches of the smoothness lab (session 76): a local build made with
 * PERF_LAB=true shows a small panel that turns parts of the site off, one by
 * one, so an eye can judge what a measurement cannot. The choice lives in
 * the address (?lab=lenis-off.hover-off), so a page can be opened with it.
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

/** How Lenis carries the page: its share of the way per frame at 60 Hz. */
export const LENIS_FEEL = {
  /** As the site has it: Lenis's own 0.1. */
  now: 0.1,
  /** Softer and longer. */
  soft: 0.07,
  /** Tighter. */
  firm: 0.16,
  /** Short: the page arrives in a third of a second. */
  short: 0.25,
} as const;

export type LabChoice = {
  /** "off": no Lenis, the browser scrolls itself. Otherwise the feel. */
  lenis: "off" | keyof typeof LENIS_FEEL;
  /** Blocks appear as they scroll into view (src/lib/reveal.ts). */
  reveal: boolean;
  /** No hover while the wheel carries the page (src/lib/glide.ts). */
  hover: boolean;
  /**
   * The 3D scene: "rest" builds it only while the page stands (session
   * 76), "once" as soon as the visitor heads for it (as before), "off"
   * leaves the picture.
   */
  scene: "rest" | "once" | "off";
  /** The drawings made in code (CodeVisual), with their tilt and drift. */
  drawings: boolean;
  /** will-change on the blocks that wait to appear. */
  layers: boolean;
};

export const LAB_DEFAULTS: LabChoice = {
  lenis: "now",
  reveal: true,
  hover: true,
  scene: "rest",
  drawings: true,
  layers: true,
};

/** The name of the choice in the address. */
export const LAB_PARAM = "lab";

const SWITCHES = ["reveal", "hover", "drawings", "layers"] as const;

/**
 * The choice an address carries: ?lab=lenis-off.hover-off.scene-once. What
 * it does not name stays as the site has it; what it names wrongly, too.
 */
export function readLab(search: string): LabChoice {
  const choice = { ...LAB_DEFAULTS };
  const value = new URLSearchParams(search).get(LAB_PARAM);
  if (!value) return choice;
  for (const part of value.split(".")) {
    const cut = part.indexOf("-");
    const name = part.slice(0, cut);
    const to = part.slice(cut + 1);
    if (name === "lenis" && (to === "off" || Object.hasOwn(LENIS_FEEL, to))) {
      choice.lenis = to as LabChoice["lenis"];
    } else if (name === "scene" && ["rest", "once", "off"].includes(to)) {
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
  if (choice.lenis !== LAB_DEFAULTS.lenis) parts.push(`lenis-${choice.lenis}`);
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
