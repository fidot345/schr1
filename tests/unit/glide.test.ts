import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  GLIDING,
  type GlideParts,
  holdHoverWhileGliding,
  MOUSE_REST,
} from "@/lib/glide";

type Listener = (event: unknown) => void;

/** Lenis as the hold sees it: a state and its "scroll" event. */
const fakeLenis = () => {
  const handlers = new Set<() => void>();
  return {
    isScrolling: false as boolean | "smooth" | "native",
    handlers,
    on: (_event: "scroll", handler: () => void) => {
      handlers.add(handler);
      return () => handlers.delete(handler);
    },
    /** One "scroll" of Lenis in the given state. */
    frame(state: boolean | "smooth" | "native") {
      this.isScrolling = state;
      for (const handler of handlers) handler();
    },
  };
};

/** An element that knows what it holds. */
const fakeElement = (...inside: object[]) => ({
  contains: (other: object | null) => inside.includes(other as object),
});

const setUp = () => {
  const attributes = new Map<string, string>();
  const listeners = new Map<string, Set<Listener>>();
  let time = 1000;
  let under: object | null = null;
  const passOn = vi.fn();
  const lenis = fakeLenis();

  const parts = {
    root: {
      setAttribute: (name: string, value: string) => {
        attributes.set(name, value);
      },
      removeAttribute: (name: string) => {
        attributes.delete(name);
      },
    },
    target: {
      addEventListener: (type: string, listener: Listener) => {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type)?.add(listener);
      },
      removeEventListener: (type: string, listener: Listener) => {
        listeners.get(type)?.delete(listener);
      },
    },
    now: () => time,
    elementAt: () => under,
    passOn,
  } as unknown as GlideParts;

  const send = (type: string, event: object = {}) => {
    for (const listener of listeners.get(type) ?? []) listener(event);
  };

  return {
    lenis,
    passOn,
    send,
    listeners,
    start: () => holdHoverWhileGliding(lenis, parts),
    held: () => attributes.has(GLIDING),
    wait: (ms: number) => {
      time += ms;
    },
    putUnder: (element: object | null) => {
      under = element;
    },
    /** A click with the methods the hold calls. */
    click: (target: object) => ({
      target,
      clientX: 640,
      clientY: 400,
      stopImmediatePropagation: vi.fn(),
      preventDefault: vi.fn(),
    }),
  };
};

describe("no hover while the wheel carries the page", () => {
  let page: ReturnType<typeof setUp>;

  beforeEach(() => {
    page = setUp();
  });

  it("holds while Lenis carries the page, to the end of the glide", () => {
    page.start();
    expect(page.held()).toBe(false);

    page.lenis.frame("smooth");
    expect(page.held()).toBe(true);
    page.lenis.frame("smooth");
    expect(page.held()).toBe(true);

    page.lenis.frame(false);
    expect(page.held()).toBe(false);
  });

  it("leaves the browser's own scroll alone: keyboard, scrollbar, touch", () => {
    page.start();
    page.lenis.frame("native");
    expect(page.held()).toBe(false);
  });

  it("lets go at once when the mouse really moves", () => {
    page.start();
    page.send("pointermove", { screenX: 500, screenY: 300 });
    page.wait(MOUSE_REST);
    page.lenis.frame("smooth");
    expect(page.held()).toBe(true);

    page.send("pointermove", { screenX: 501, screenY: 300 });
    expect(page.held()).toBe(false);
  });

  it("keeps hover with a moving mouse, and holds again once it rests", () => {
    page.start();
    page.send("pointermove", { screenX: 500, screenY: 300 });
    page.lenis.frame("smooth");
    expect(page.held()).toBe(false);

    page.wait(MOUSE_REST - 1);
    page.lenis.frame("smooth");
    expect(page.held()).toBe(false);

    page.wait(1);
    page.lenis.frame("smooth");
    expect(page.held()).toBe(true);
  });

  it("does not take the page moving under the mouse for a move", () => {
    page.start();
    page.send("pointermove", { screenX: 500, screenY: 300 });
    page.wait(MOUSE_REST);
    page.lenis.frame("smooth");

    // The browser reports the mouse again, where it was.
    page.send("pointermove", { screenX: 500, screenY: 300 });
    expect(page.held()).toBe(true);
  });

  it("lets go on a press and passes the click on to what lies there", () => {
    const link = fakeElement();
    const body = fakeElement(link);
    page.start();
    page.lenis.frame("smooth");

    page.send("pointerdown");
    expect(page.held()).toBe(false);

    page.putUnder(link);
    const click = page.click(body);
    page.send("click", click);
    expect(click.stopImmediatePropagation).toHaveBeenCalledOnce();
    expect(click.preventDefault).toHaveBeenCalledOnce();
    expect(page.passOn).toHaveBeenCalledExactlyOnceWith(click, link);

    // Only the click of that one press.
    const next = page.click(body);
    page.send("click", next);
    expect(page.passOn).toHaveBeenCalledOnce();
    expect(next.stopImmediatePropagation).not.toHaveBeenCalled();
  });

  it("leaves a click alone that hit its mark", () => {
    const link = fakeElement();
    page.start();
    page.lenis.frame("smooth");
    page.send("pointerdown");

    // The header does not move with the page: the press landed on its link.
    page.putUnder(link);
    const click = page.click(link);
    page.send("click", click);
    expect(page.passOn).not.toHaveBeenCalled();
    expect(click.stopImmediatePropagation).not.toHaveBeenCalled();
  });

  it("leaves a click alone when nothing else lies under the mouse", () => {
    const body = fakeElement();
    const elsewhere = fakeElement();
    page.start();
    page.lenis.frame("smooth");
    page.send("pointerdown");

    page.putUnder(null);
    page.send("click", page.click(body));
    page.lenis.frame("smooth");
    page.send("pointerdown");
    // What lies there is not inside the element the click landed on.
    page.putUnder(elsewhere);
    page.send("click", page.click(body));
    expect(page.passOn).not.toHaveBeenCalled();
  });

  it("passes nothing on after a press outside the hold", () => {
    const link = fakeElement();
    const body = fakeElement(link);
    page.start();
    page.send("pointerdown");
    page.putUnder(link);
    page.send("click", page.click(body));
    expect(page.passOn).not.toHaveBeenCalled();
  });

  it("holds hover with the mouse for a moment after a press", () => {
    page.start();
    page.lenis.frame("smooth");
    page.send("pointerdown");
    page.lenis.frame("smooth");
    expect(page.held()).toBe(false);

    page.wait(MOUSE_REST);
    page.lenis.frame("smooth");
    expect(page.held()).toBe(true);
  });

  it("stops listening and lifts the hold when it is taken away", () => {
    const stop = page.start();
    page.lenis.frame("smooth");
    expect(page.held()).toBe(true);

    stop();
    expect(page.held()).toBe(false);
    expect(page.lenis.handlers.size).toBe(0);
    for (const [, set] of page.listeners) expect(set.size).toBe(0);

    page.lenis.frame("smooth");
    expect(page.held()).toBe(false);
  });
});
