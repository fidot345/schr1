/*
 * No hover while the wheel carries the page (session 74).
 *
 * Lenis moves the page from script, frame by frame. After each such move
 * the browser asks again what lies under the mouse, also under a mouse
 * that stands still; with its own scroll it asks once, when the scroll has
 * ended. So under Lenis every link that slides under the mouse is hovered
 * for a few frames: its hover look starts and stops, and the browser tells
 * its own window which address to show for the link. On the laptop of the
 * measurement that alone costs frames: a page of nothing but links, scrolled
 * with Lenis, showed 90 % of its frames on time, the same page without the
 * links 99 % (scripts/measure-scroll.mjs).
 *
 * While Lenis carries the page under a mouse at rest, <html> carries
 * data-gliding, and globals.css takes the moving content (main, footer) out
 * of the mouse's reach: nothing there is hovered, as during the browser's
 * own scroll. The hold lasts until the page stands, also through the slow
 * end of the glide and the pauses of the wheel: a hover that comes back
 * while the page still moves costs the same frames. A real move of the
 * mouse or a press lifts it at once. The header and the bars do not move
 * with the page and stay as they are.
 *
 * A press during the hold lands behind the content, so the click that
 * follows it would miss the link or button under the mouse. It is passed
 * on to what lies there (clickAgain) — when the same thing lies there at
 * the press and at the release. The page may go on under a pressed button;
 * a press on one thing and a release on another is no click, here as for
 * the browser. While a button is down, the hold stays off.
 */

import type Lenis from "lenis";

/** On <html> while the hold is on. */
export const GLIDING = "data-gliding";

/** For this long after a real move, hover follows the mouse. In ms. */
export const MOUSE_REST = 200;

/** What a press focuses; the click passed on focuses it as well. */
const FOCUSABLE =
  "a[href], button, input, select, textarea, summary, [tabindex]";

/** The part of Lenis the hold reads. */
type Glide = {
  isScrolling: Lenis["isScrolling"];
  on: (event: "scroll", handler: () => void) => () => void;
};

/** What the hold works with; tests pass stand-ins. */
export type GlideParts = {
  /** <html>: carries data-gliding. */
  root: Pick<HTMLElement, "setAttribute" | "removeAttribute">;
  /** The window: it hears the mouse before the page does. */
  target: Pick<Window, "addEventListener" | "removeEventListener">;
  /** The clock, in ms. */
  now: () => number;
  /** The element at a point of the window. */
  elementAt: (x: number, y: number) => Element | null;
  /** Gives a click to the element it was meant for (clickAgain). */
  passOn: (click: MouseEvent, meant: Element) => void;
};

/**
 * Holds hover back while `lenis` carries the page under a mouse at rest.
 * Returns the clean-up, which also lifts a hold that is on.
 */
export function holdHoverWhileGliding(
  lenis: Glide,
  parts: GlideParts,
): () => void {
  const { root, target, now, elementAt, passOn } = parts;
  let held = false;
  let down = false;
  /** What lay under the mouse at a press of the main button in the hold. */
  let pressed: Element | null = null;
  let lastMove = Number.NEGATIVE_INFINITY;
  let place: { x: number; y: number } | null = null;

  const release = () => {
    if (!held) return;
    held = false;
    root.removeAttribute(GLIDING);
  };

  const onScroll = () => {
    // "smooth": Lenis carries the page after the wheel. The browser's own
    // scroll (keyboard, scrollbar, touch) is "native" and needs no hold.
    if (lenis.isScrolling !== "smooth") {
      release();
    } else if (!held && !down && now() - lastMove >= MOUSE_REST) {
      held = true;
      root.setAttribute(GLIDING, "");
    }
  };

  const onMove = (event: PointerEvent) => {
    // A button let go where the window did not hear of it.
    if (event.buttons === 0) down = false;
    // After a scroll the browser may report the mouse again, at the same
    // place: the page moved, not the mouse.
    if (place?.x === event.screenX && place.y === event.screenY) return;
    place = { x: event.screenX, y: event.screenY };
    lastMove = now();
    release();
  };

  const onPress = (event: PointerEvent) => {
    const inHold = held;
    down = true;
    lastMove = now();
    release();
    // With the hold lifted, the browser says what the press was meant for.
    pressed =
      inHold && event.button === 0
        ? elementAt(event.clientX, event.clientY)
        : null;
  };

  const onLift = () => {
    down = false;
  };

  const onCancel = () => {
    down = false;
    pressed = null;
  };

  const onClick = (event: MouseEvent) => {
    const atPress = pressed;
    pressed = null;
    if (!atPress) return;
    // The page went on under the button, or the mouse was dragged away.
    if (elementAt(event.clientX, event.clientY) !== atPress) return;
    const meant = atPress;
    const landed = event.target as Node | null;
    // The press landed behind the content: on <body> or <html>, which hold
    // the element that was meant. A click that hit its mark is left alone.
    if (!landed || landed === meant) return;
    if (!landed.contains(meant)) return;
    event.stopImmediatePropagation();
    event.preventDefault();
    passOn(event, meant);
  };

  const stopListening = lenis.on("scroll", onScroll);
  target.addEventListener("pointermove", onMove, {
    capture: true,
    passive: true,
  });
  target.addEventListener("pointerdown", onPress, {
    capture: true,
    passive: true,
  });
  target.addEventListener("pointerup", onLift, {
    capture: true,
    passive: true,
  });
  target.addEventListener("pointercancel", onCancel, {
    capture: true,
    passive: true,
  });
  target.addEventListener("click", onClick, { capture: true });

  return () => {
    stopListening();
    target.removeEventListener("pointermove", onMove, { capture: true });
    target.removeEventListener("pointerdown", onPress, { capture: true });
    target.removeEventListener("pointerup", onLift, { capture: true });
    target.removeEventListener("pointercancel", onCancel, { capture: true });
    target.removeEventListener("click", onClick, { capture: true });
    release();
  };
}

/**
 * The click of a press that came during the hold, given to the element
 * under the mouse: the same click with the same keys, and the focus a
 * press would have set.
 */
export function clickAgain(click: MouseEvent, meant: Element): void {
  const field = meant.closest<HTMLElement>(FOCUSABLE);
  field?.focus({ preventScroll: true });
  meant.dispatchEvent(
    new MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      composed: true,
      view: click.view,
      detail: click.detail,
      screenX: click.screenX,
      screenY: click.screenY,
      clientX: click.clientX,
      clientY: click.clientY,
      ctrlKey: click.ctrlKey,
      shiftKey: click.shiftKey,
      altKey: click.altKey,
      metaKey: click.metaKey,
      button: click.button,
      buttons: click.buttons,
    }),
  );
}
