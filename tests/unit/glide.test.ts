import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  clickAgain,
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
    // A press of the main button, unless the test says otherwise.
    const whole = type === "pointerdown" ? { button: 0, ...event } : event;
    for (const listener of listeners.get(type) ?? []) listener(whole);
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

    page.putUnder(link);
    page.send("pointerdown");
    expect(page.held()).toBe(false);
    page.send("pointerup");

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

    // The header does not move with the page: the press landed on its link.
    page.putUnder(link);
    page.send("pointerdown");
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

    page.putUnder(null);
    page.send("pointerdown");
    page.send("pointerup");
    page.send("click", page.click(body));
    page.wait(MOUSE_REST);
    page.lenis.frame("smooth");
    expect(page.held()).toBe(true);
    // What lies there is not inside the element the click landed on.
    page.putUnder(elsewhere);
    page.send("pointerdown");
    page.send("pointerup");
    page.send("click", page.click(body));
    expect(page.passOn).not.toHaveBeenCalled();
  });

  it("passes nothing on when the page went on under the pressed button", () => {
    const link = fakeElement();
    const next = fakeElement();
    const body = fakeElement(link, next);
    page.start();
    page.lenis.frame("smooth");

    page.putUnder(link);
    page.send("pointerdown");
    // The glide carried the next link under the mouse before the release;
    // so does a drag that ends on it.
    page.putUnder(next);
    page.send("pointerup");
    const click = page.click(body);
    page.send("click", click);
    expect(page.passOn).not.toHaveBeenCalled();
    expect(click.stopImmediatePropagation).not.toHaveBeenCalled();

    // And nothing is left over for a later click.
    page.putUnder(link);
    page.send("click", page.click(body));
    expect(page.passOn).not.toHaveBeenCalled();
  });

  it("passes on the click of the main button only", () => {
    const link = fakeElement();
    const body = fakeElement(link);
    page.start();
    page.lenis.frame("smooth");

    page.putUnder(link);
    page.send("pointerdown", { button: 1 });
    page.send("pointerup");
    page.send("click", page.click(body));
    expect(page.passOn).not.toHaveBeenCalled();
  });

  it("does not hold while a button is down, however long", () => {
    const link = fakeElement();
    const body = fakeElement(link);
    page.start();
    page.lenis.frame("smooth");

    page.putUnder(link);
    page.send("pointerdown");
    page.wait(MOUSE_REST * 3);
    page.lenis.frame("smooth");
    expect(page.held()).toBe(false);

    // The slow click still reaches the link.
    page.send("pointerup");
    page.send("click", page.click(body));
    expect(page.passOn).toHaveBeenCalledOnce();

    page.lenis.frame("smooth");
    expect(page.held()).toBe(true);
  });

  it("holds again when the button came up where the window did not hear it", () => {
    page.start();
    page.send("pointerdown");
    page.wait(MOUSE_REST);
    page.lenis.frame("smooth");
    expect(page.held()).toBe(false);

    // The mouse comes back with no button down.
    page.send("pointermove", { screenX: 10, screenY: 10, buttons: 0 });
    page.wait(MOUSE_REST);
    page.lenis.frame("smooth");
    expect(page.held()).toBe(true);
  });

  it("forgets a press that was cancelled", () => {
    const link = fakeElement();
    const body = fakeElement(link);
    page.start();
    page.lenis.frame("smooth");

    page.putUnder(link);
    page.send("pointerdown");
    page.send("pointercancel");
    page.send("click", page.click(body));
    expect(page.passOn).not.toHaveBeenCalled();

    page.wait(MOUSE_REST);
    page.lenis.frame("smooth");
    expect(page.held()).toBe(true);
  });

  it("passes nothing on after a press outside the hold", () => {
    const link = fakeElement();
    const body = fakeElement(link);
    page.start();
    page.putUnder(link);
    page.send("pointerdown");
    page.send("pointerup");
    page.send("click", page.click(body));
    expect(page.passOn).not.toHaveBeenCalled();
  });

  it("holds hover with the mouse for a moment after a press", () => {
    page.start();
    page.lenis.frame("smooth");
    page.send("pointerdown");
    page.send("pointerup");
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

describe("the click passed on", () => {
  it("is the same click on the element that was meant, with its focus", () => {
    const focus = vi.fn();
    const sent: MouseEvent[] = [];
    const field = { focus };
    const meant = {
      closest: vi.fn(() => field),
      dispatchEvent: (event: MouseEvent) => {
        sent.push(event);
        return true;
      },
    } as unknown as Element;
    const click = {
      view: null,
      detail: 1,
      screenX: 900,
      screenY: 500,
      clientX: 640,
      clientY: 400,
      ctrlKey: true,
      shiftKey: false,
      altKey: false,
      metaKey: false,
      button: 0,
      buttons: 0,
    } as MouseEvent;

    class FakeMouseEvent {
      constructor(
        public type: string,
        public init: MouseEventInit,
      ) {}
    }
    vi.stubGlobal("MouseEvent", FakeMouseEvent);
    try {
      clickAgain(click, meant);
    } finally {
      vi.unstubAllGlobals();
    }

    expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
    expect(sent).toHaveLength(1);
    const again = sent[0] as unknown as FakeMouseEvent;
    expect(again.type).toBe("click");
    expect(again.init).toMatchObject({
      bubbles: true,
      cancelable: true,
      clientX: 640,
      clientY: 400,
      ctrlKey: true,
      button: 0,
    });
  });
});
