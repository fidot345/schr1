import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  LAB_DEFAULTS,
  labChoice,
  labEnabled,
  readLab,
  writeLab,
} from "@/lib/perf-lab";

/*
 * The smoothness lab (session 76) exists only in a local build made with
 * PERF_LAB=true: not in a build without the variable, and never on Vercel.
 */

describe("labEnabled: which build carries the lab", () => {
  it("is a local build made with PERF_LAB=true", () => {
    expect(labEnabled({ PERF_LAB: "true" })).toBe(true);
    expect(labEnabled({ PERF_LAB: " true " })).toBe(true);
  });

  it("is no build without the variable or with another value", () => {
    expect(labEnabled({})).toBe(false);
    expect(labEnabled({ PERF_LAB: "" })).toBe(false);
    expect(labEnabled({ PERF_LAB: "false" })).toBe(false);
    expect(labEnabled({ PERF_LAB: "1" })).toBe(false);
    expect(labEnabled({ PERF_LAB: "TRUE" })).toBe(false);
  });

  it("is no build on Vercel, whatever the variable says", () => {
    expect(labEnabled({ PERF_LAB: "true", VERCEL: "1" })).toBe(false);
  });
});

describe("the choice in the address", () => {
  it("is the site as it is without ?lab=", () => {
    expect(readLab("")).toEqual(LAB_DEFAULTS);
    expect(readLab("?stelle=schreiner")).toEqual(LAB_DEFAULTS);
    expect(writeLab(LAB_DEFAULTS)).toBe("");
  });

  it("names only what differs, and reads it back", () => {
    const choice = {
      ...LAB_DEFAULTS,
      scene: "once",
      reveal: false,
      layers: false,
    } as const;
    const value = writeLab(choice);
    expect(value).toBe("scene-once.reveal-off.layers-off");
    expect(readLab(`?lab=${value}`)).toEqual(choice);
  });

  it("reads every way of the scene", () => {
    for (const scene of ["rest", "once", "off"] as const) {
      expect(readLab(`?lab=scene-${scene}`).scene).toBe(scene);
    }
  });

  it("leaves what is named wrongly as the site has it", () => {
    expect(readLab("?lab=lenis-wild.scene-never.hover-maybe.nothing")).toEqual(
      LAB_DEFAULTS,
    );
    expect(readLab("?lab=toString-off.constructor-on")).toEqual(LAB_DEFAULTS);
    // Lenis and its switches are gone (session 77): an old address names
    // nothing.
    expect(readLab("?lab=lenis-off.lenis-soft.lenis-toString")).toEqual(
      LAB_DEFAULTS,
    );
  });

  it("switches the hold on hover off again (session 79, decision 14)", () => {
    expect(readLab("?lab=hover-off")).toEqual({
      ...LAB_DEFAULTS,
      hover: false,
    });
    expect(writeLab({ ...LAB_DEFAULTS, hover: false })).toBe("hover-off");
  });

  it("switches the fade of the photographs on: none on the site, the simple one of session 80 in the lab (decision 17)", () => {
    // The measurement of session 81 found the fade worse in the first pass
    // down: the site lets a photo stand, and so does the lab by default.
    expect(LAB_DEFAULTS.photos).toBe(false);
    expect(readLab("?lab=photos-on")).toEqual({
      ...LAB_DEFAULTS,
      photos: true,
    });
    expect(writeLab({ ...LAB_DEFAULTS, photos: true })).toBe("photos-on");
    expect(writeLab({ ...LAB_DEFAULTS, layers: false, photos: true })).toBe(
      "layers-off.photos-on",
    );
    // An address of session 80 with photos-off is the site as it is now.
    expect(readLab("?lab=photos-off")).toEqual(LAB_DEFAULTS);
    // On, the panel adds the fade's rules; its sides are still named.
    const panel = readFileSync("src/components/lab/PerfLab.tsx", "utf8");
    expect(panel).toMatch(/choice\.photos \? RULES\.photos : ""/);
    expect(panel).toMatch(/photos: \["fade", "none"\]/);
  });
});

describe("labChoice: the choice of the open page", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("is the site as it is in a build without the lab, whatever the address", () => {
    vi.stubGlobal("window", {
      location: { search: "?lab=reveal-off.layers-off.scene-off" },
    });
    vi.stubEnv("PERF_LAB", "");
    expect(labChoice()).toBe(LAB_DEFAULTS);
    vi.stubEnv("PERF_LAB", "false");
    expect(labChoice()).toBe(LAB_DEFAULTS);
  });

  it("is the site as it is on the server of a lab build", () => {
    vi.stubEnv("PERF_LAB", "true");
    expect(labChoice()).toBe(LAB_DEFAULTS);
  });

  it("is what the address says in a lab build", () => {
    vi.stubGlobal("window", { location: { search: "?lab=reveal-off" } });
    vi.stubEnv("PERF_LAB", "true");
    expect(labChoice()).toEqual({ ...LAB_DEFAULTS, reveal: false });
  });
});
