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
      lenis: "off",
      scene: "once",
      hover: false,
      layers: false,
    } as const;
    const value = writeLab(choice);
    expect(value).toBe("lenis-off.scene-once.hover-off.layers-off");
    expect(readLab(`?lab=${value}`)).toEqual(choice);
  });

  it("reads every feel of Lenis and every way of the scene", () => {
    for (const lenis of ["off", "now", "soft", "firm", "short"] as const) {
      expect(readLab(`?lab=lenis-${lenis}`).lenis).toBe(lenis);
    }
    for (const scene of ["rest", "once", "off"] as const) {
      expect(readLab(`?lab=scene-${scene}`).scene).toBe(scene);
    }
  });

  it("leaves what is named wrongly as the site has it", () => {
    expect(readLab("?lab=lenis-wild.scene-never.hover-maybe.nothing")).toEqual(
      LAB_DEFAULTS,
    );
    expect(readLab("?lab=toString-off.constructor-on")).toEqual(LAB_DEFAULTS);
    // Not a feel of Lenis, though every object has one of that name: the
    // softness of the scroll would be a function.
    expect(
      readLab("?lab=lenis-toString.lenis-constructor.lenis-__proto__"),
    ).toEqual(LAB_DEFAULTS);
  });
});

describe("labChoice: the choice of the open page", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("is the site as it is in a build without the lab, whatever the address", () => {
    vi.stubGlobal("window", {
      location: { search: "?lab=lenis-off.reveal-off.scene-off" },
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
    vi.stubGlobal("window", { location: { search: "?lab=lenis-off" } });
    vi.stubEnv("PERF_LAB", "true");
    expect(labChoice()).toEqual({ ...LAB_DEFAULTS, lenis: "off" });
  });
});
