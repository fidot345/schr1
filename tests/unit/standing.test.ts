import { describe, expect, it } from "vitest";
import { STAND, type StandingParts, watchStanding } from "@/lib/standing";

/*
 * "The page stands" (session 76): the heavy steps of the 3D scene wait for
 * it, so none of them runs while the visitor scrolls.
 */

const setUp = () => {
  let time = 1000;
  let scrolled: (() => void) | undefined;
  const timers: { at: number; run: () => void }[] = [];
  const parts: StandingParts = {
    target: {
      addEventListener: (type: string, listener: unknown) => {
        if (type === "scroll") scrolled = listener as () => void;
      },
    },
    now: () => time,
    later: (run, ms) => {
      timers.push({ at: time + ms, run });
    },
  };
  /** Time goes on by `ms`; the timers that are due run in their order. */
  const pass = async (ms: number) => {
    const end = time + ms;
    for (;;) {
      timers.sort((a, b) => a.at - b.at);
      const next = timers[0];
      if (!next || next.at > end) break;
      timers.shift();
      time = next.at;
      next.run();
      await Promise.resolve();
    }
    time = end;
    await Promise.resolve();
  };
  return { parts, pass, scroll: () => scrolled?.() };
};

const settled = async (promise: Promise<void>) => {
  let done = false;
  promise.then(() => {
    done = true;
  });
  await Promise.resolve();
  await Promise.resolve();
  return () => done;
};

describe("watchStanding", () => {
  it("takes the page for moving until it has watched it for a moment", async () => {
    const { parts, pass } = setUp();
    const standing = watchStanding(parts);
    const done = await settled(standing());
    expect(done()).toBe(false);
    await pass(STAND - 1);
    expect(done()).toBe(false);
    await pass(1);
    expect(done()).toBe(true);
  });

  it("resolves at once while the page stands", async () => {
    const { parts, pass } = setUp();
    const standing = watchStanding(parts);
    await pass(STAND + 50);
    const done = await settled(standing());
    expect(done()).toBe(true);
  });

  it("waits as long as scroll events keep coming", async () => {
    const { parts, pass, scroll } = setUp();
    const standing = watchStanding(parts);
    await pass(STAND);
    scroll();
    const done = await settled(standing());
    // A glide: a scroll event with every frame, for a second.
    for (let frame = 0; frame < 60; frame += 1) {
      await pass(16);
      scroll();
      expect(done()).toBe(false);
    }
    await pass(STAND - 1);
    expect(done()).toBe(false);
    await pass(1);
    expect(done()).toBe(true);
  });

  it("makes each caller wait for the same rest", async () => {
    const { parts, pass, scroll } = setUp();
    const standing = watchStanding(parts);
    await pass(STAND);
    scroll();
    const first = await settled(standing());
    await pass(100);
    const second = await settled(standing());
    await pass(STAND - 100);
    expect(first()).toBe(true);
    expect(second()).toBe(true);
  });
});
