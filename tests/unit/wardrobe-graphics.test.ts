import { describe, expect, it } from "vitest";
import {
  type AskContext,
  graphicsOf,
  isSoftwareRenderer,
  rendererOf,
} from "@/components/wardrobe/graphics";

/*
 * BRIEF.md section 4 "Запасной вариант": a browser that draws WebGL
 * without a graphics card gets the still picture, decided before the 3D
 * code is fetched. What draws is told by the browser giving no context to
 * a page that asks not to get a slow one, or by the name of the renderer.
 */

const RENDERER = 0x1f01;
const UNMASKED_RENDERER_WEBGL = 0x9246;

type FakeContext = NonNullable<ReturnType<AskContext>> & {
  /** Every extension asked of the context, in order. */
  asked: string[];
  /** Whether the context was given back. */
  lost: boolean;
};

/**
 * A context as a browser gives it: `renderer` is what it answers for
 * RENDERER, `unmasked` what the extension with the real name tells (none
 * without it).
 */
function context(renderer: string, unmasked?: string): FakeContext {
  const fake: FakeContext = {
    RENDERER,
    asked: [],
    lost: false,
    getParameter: (name: number) =>
      name === RENDERER
        ? renderer
        : name === UNMASKED_RENDERER_WEBGL
          ? unmasked
          : null,
    getExtension: (name: string) => {
      fake.asked.push(name);
      if (name === "WEBGL_debug_renderer_info" && unmasked !== undefined) {
        return { UNMASKED_RENDERER_WEBGL };
      }
      if (name === "WEBGL_lose_context") {
        return {
          loseContext: () => {
            fake.lost = true;
          },
        };
      }
      return null;
    },
  } as FakeContext;
  return fake;
}

/** A browser that answers each ask, in order, with the next of `answers`. */
function browser(...answers: (FakeContext | null)[]) {
  const asks: (WebGLContextAttributes | undefined)[] = [];
  const ask: AskContext = (attributes) => {
    asks.push(attributes);
    return answers[asks.length - 1] ?? null;
  };
  return { ask, asks };
}

/** Names as browsers tell them. */
const SOFTWARE = [
  // Headless Chrome 160, as the e2e tests and PageSpeed run it.
  "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)",
  "Google SwiftShader",
  // Windows without a graphics driver.
  "ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0, D3D11)",
  // Mesa on Linux without a graphics card, in Chrome and as Firefox shortens it.
  "ANGLE (Mesa, llvmpipe (LLVM 15.0.7 256 bits), OpenGL 4.5)",
  "llvmpipe",
  "softpipe",
  "Mesa/X.org, swrast",
  "Apple Software Renderer",
  "Software Rasterizer",
];
const CARDS = [
  "ANGLE (Intel, Intel(R) Arc(TM) Graphics (0x00007D55) Direct3D11 vs_5_0 ps_5_0, D3D11)",
  "ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002504) Direct3D11 vs_5_0 ps_5_0, D3D11)",
  "ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11)",
  "ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)",
  "Apple GPU",
  "Adreno (TM) 730",
  "Mali-G78",
  // Names that tell nothing: not taken for a software renderer.
  "Generic Renderer",
  "WebKit WebGL",
  "",
];

describe("isSoftwareRenderer", () => {
  it.each(SOFTWARE)("finds %s drawing on the processor", (name) => {
    expect(isSoftwareRenderer(name)).toBe(true);
  });

  it.each(CARDS)("takes %s for a graphics card", (name) => {
    expect(isSoftwareRenderer(name)).toBe(false);
  });
});

describe("rendererOf", () => {
  it("takes the name Firefox tells as RENDERER and does not ask for the extension, which warns there", () => {
    const firefox = context("llvmpipe", "llvmpipe (LLVM 15.0.7, 256 bits)");

    expect(rendererOf(firefox)).toBe("llvmpipe");
    expect(firefox.asked).toEqual([]);
  });

  it("asks the extension where RENDERER is masked, as in Chrome and Safari", () => {
    const chrome = context("WebKit WebGL", SOFTWARE[0]);

    expect(rendererOf(chrome)).toBe(SOFTWARE[0]);
    expect(chrome.asked).toEqual(["WEBGL_debug_renderer_info"]);
  });

  it("keeps the masked name where the extension is missing", () => {
    expect(rendererOf(context("WebKit WebGL"))).toBe("WebKit WebGL");
  });
});

describe("graphicsOf", () => {
  it("finds a graphics card: one context, asked for without a slow renderer, and given back", () => {
    const card = context("WebKit WebGL", CARDS[0]);
    const { ask, asks } = browser(card);

    expect(graphicsOf(ask)).toBe("card");
    expect(asks).toEqual([{ failIfMajorPerformanceCaveat: true }]);
    expect(card.lost).toBe(true);
  });

  it("finds a software renderer by its name, where the browser gives it all the same", () => {
    const swiftShader = context("WebKit WebGL", SOFTWARE[0]);
    const { ask, asks } = browser(swiftShader);

    expect(graphicsOf(ask)).toBe("software");
    expect(asks).toHaveLength(1);
    expect(swiftShader.lost).toBe(true);
  });

  it("finds a software renderer where the browser gives a context only to a page that takes a slow one", () => {
    const slow = context("WebKit WebGL", CARDS[0]);
    const { ask, asks } = browser(null, slow);

    expect(graphicsOf(ask)).toBe("software");
    expect(asks).toEqual([{ failIfMajorPerformanceCaveat: true }, undefined]);
    expect(slow.lost).toBe(true);
  });

  it("finds no WebGL 2 where no context comes at all", () => {
    const { ask, asks } = browser(null, null);

    expect(graphicsOf(ask)).toBe("none");
    expect(asks).toHaveLength(2);
  });

  it("takes a browser that hides the name of its renderer for a graphics card", () => {
    expect(graphicsOf(browser(context("Apple GPU")).ask)).toBe("card");
    expect(graphicsOf(browser(context("WebKit WebGL")).ask)).toBe("card");
  });
});
