import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  clickAgain,
  GLIDE,
  GLIDING,
  type GlideParts,
  holdHoverWhileGliding,
  MOUSE_REST,
  STILL,
} from "@/lib/glide";

type Listener = (event: unknown) => void;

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
  /** Timers of the hold, run as the test's clock passes them. */
  let timers: { at: number; run: () => void }[] = [];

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
    later: (run: () => void, ms: number) => {
      const timer = { at: time + ms, run };
      timers.push(timer);
      return () => {
        timers = timers.filter((other) => other !== timer);
      };
    },
    elementAt: () => under,
    passOn,
  } as unknown as GlideParts;

  const send = (type: string, event: object = {}) => {
    // A mouse, and a press of its main button, unless the test says otherwise.
    const pointer = type.startsWith("pointer") ? { pointerType: "mouse" } : {};
    const press = type === "pointerdown" ? { button: 0 } : {};
    const whole = { ...pointer, ...press, ...event };
    for (const listener of [...(listeners.get(type) ?? [])]) listener(whole);
  };

  return {
    passOn,
    send,
    listeners,
    start: () => holdHoverWhileGliding(parts),
    held: () => attributes.has(GLIDING),
    /**
     * One notch of the wheel, and the page glides with it: it moves in the
     * frame of the notch and in the frames after it (one scroll event each).
     */
    scroll: () => {
      send("wheel");
      for (let frame = 0; frame < GLIDE; frame += 1) send("scroll");
    },
    /** One notch the browser carries out at once: the page jumps, in one frame. */
    jump: () => {
      send("wheel");
      send("scroll");
    },
    /** The page moved without the wheel: a jump, the keyboard, a script. */
    moveOnly: () => send("scroll"),
    wait: (ms: number) => {
      const end = time + ms;
      for (;;) {
        const due = timers
          .filter((timer) => timer.at <= end)
          .sort((a, b) => a.at - b.at)[0];
        if (!due) break;
        timers = timers.filter((timer) => timer !== due);
        time = due.at;
        due.run();
      }
      time = end;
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

describe("no hover while the wheel moves the page", () => {
  let page: ReturnType<typeof setUp>;

  beforeEach(() => {
    page = setUp();
  });

  it("holds while the page moves, until it stands", () => {
    page.start();
    expect(page.held()).toBe(false);

    page.scroll();
    expect(page.held()).toBe(true);
    page.wait(STILL - 1);
    page.scroll();
    page.wait(STILL - 1);
    expect(page.held(), "the slow end of the scroll").toBe(true);

    page.wait(1);
    expect(page.held(), "the page stands").toBe(false);
  });

  it("lays the sheet once the page glides, not with the notch itself", () => {
    // Decision 14: a press right after the notch reaches the link under
    // the mouse; the sheet comes in the second frame of the glide.
    page.start();
    page.send("wheel");
    expect(page.held(), "the notch").toBe(false);
    page.send("scroll");
    expect(page.held(), "the frame of the notch").toBe(false);
    page.send("scroll");
    expect(page.held(), "the page glides on").toBe(true);
  });

  it("lays no sheet for a notch carried out at once, and a press right after it lands where it was meant", () => {
    const link = fakeElement();
    const body = fakeElement(link);
    page.start();
    page.jump();
    expect(page.held()).toBe(false);

    // The press reached the link itself: nothing to pass on.
    page.putUnder(link);
    page.send("pointerdown");
    page.send("pointerup");
    const click = page.click(link);
    page.send("click", click);
    expect(page.passOn).not.toHaveBeenCalled();
    expect(click.stopImmediatePropagation).not.toHaveBeenCalled();

    // Nor is a later click on the page taken for it.
    page.send("click", page.click(body));
    expect(page.passOn).not.toHaveBeenCalled();
  });

  it("lays the sheet for a series of notches carried out at once", () => {
    page.start();
    page.jump();
    expect(page.held()).toBe(false);
    page.wait(STILL - 1);
    page.jump();
    expect(page.held(), "the second notch of the series").toBe(true);
    page.wait(STILL);
    expect(page.held(), "the page stands").toBe(false);

    // A notch after the page stood starts anew.
    page.jump();
    expect(page.held()).toBe(false);
  });

  it("disarms after a notch that moves nothing (the end of the page)", () => {
    page.start();
    page.send("wheel");
    page.wait(STILL);
    page.moveOnly();
    page.moveOnly();
    expect(page.held()).toBe(false);
  });

  it("holds nothing for a scroll without the wheel: a jump, the keyboard, a script", () => {
    // A click made right after such a scroll reaches what lies there (a
    // test or a person; WebKit's e2e timed out on the sheet, session 77).
    page.start();
    page.moveOnly();
    page.moveOnly();
    expect(page.held()).toBe(false);
  });

  it("leaves a finger and a pen alone: they move the page themselves", () => {
    page.start();
    page.send("pointerdown", { pointerType: "touch" });
    page.send("pointercancel", { pointerType: "touch" });
    page.wait(MOUSE_REST);
    page.scroll();
    expect(page.held()).toBe(false);

    // A mouse again, at rest: the hold is back.
    page.send("pointermove", { screenX: 5, screenY: 5 });
    page.wait(MOUSE_REST);
    page.scroll();
    expect(page.held()).toBe(true);
  });

  it("lets go at once when the mouse really moves", () => {
    page.start();
    page.send("pointermove", { screenX: 500, screenY: 300 });
    page.wait(MOUSE_REST);
    page.scroll();
    expect(page.held()).toBe(true);

    page.send("pointermove", { screenX: 501, screenY: 300 });
    expect(page.held()).toBe(false);
  });

  it("keeps hover with a moving mouse, and holds again once it rests", () => {
    page.start();
    page.send("pointermove", { screenX: 500, screenY: 300 });
    page.scroll();
    expect(page.held()).toBe(false);

    page.wait(MOUSE_REST - 1);
    page.scroll();
    expect(page.held()).toBe(false);

    page.wait(1);
    page.scroll();
    expect(page.held()).toBe(true);
  });

  it("does not take the page moving under the mouse for a move", () => {
    page.start();
    page.send("pointermove", { screenX: 500, screenY: 300 });
    page.wait(MOUSE_REST);
    page.scroll();

    // The browser reports the mouse again, where it was.
    page.send("pointermove", { screenX: 500, screenY: 300 });
    expect(page.held()).toBe(true);
  });

  it("lets go on a press and passes the click on to what lies there", () => {
    const link = fakeElement();
    const body = fakeElement(link);
    page.start();
    page.scroll();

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
    page.scroll();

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
    page.scroll();

    page.putUnder(null);
    page.send("pointerdown");
    page.send("pointerup");
    page.send("click", page.click(body));
    page.wait(MOUSE_REST);
    page.scroll();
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
    page.scroll();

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
    page.scroll();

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
    page.scroll();

    page.putUnder(link);
    page.send("pointerdown");
    page.wait(MOUSE_REST * 3);
    page.scroll();
    expect(page.held()).toBe(false);

    // The slow click still reaches the link.
    page.send("pointerup");
    page.send("click", page.click(body));
    expect(page.passOn).toHaveBeenCalledOnce();

    page.scroll();
    expect(page.held()).toBe(true);
  });

  it("holds again when the button came up where the window did not hear it", () => {
    page.start();
    page.send("pointerdown");
    page.wait(MOUSE_REST);
    page.scroll();
    expect(page.held()).toBe(false);

    // The mouse comes back with no button down.
    page.send("pointermove", { screenX: 10, screenY: 10, buttons: 0 });
    page.wait(MOUSE_REST);
    page.scroll();
    expect(page.held()).toBe(true);
  });

  it("forgets a press that was cancelled", () => {
    const link = fakeElement();
    const body = fakeElement(link);
    page.start();
    page.scroll();

    page.putUnder(link);
    page.send("pointerdown");
    page.send("pointercancel");
    page.send("click", page.click(body));
    expect(page.passOn).not.toHaveBeenCalled();

    page.wait(MOUSE_REST);
    page.scroll();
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
    page.scroll();
    page.send("pointerdown");
    page.send("pointerup");
    page.scroll();
    expect(page.held()).toBe(false);

    page.wait(MOUSE_REST);
    page.scroll();
    expect(page.held()).toBe(true);
  });

  it("stops listening and lifts the hold when it is taken away", () => {
    const stop = page.start();
    page.scroll();
    expect(page.held()).toBe(true);

    stop();
    expect(page.held()).toBe(false);
    for (const [, set] of page.listeners) expect(set.size).toBe(0);

    page.scroll();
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
