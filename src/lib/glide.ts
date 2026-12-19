/*
 * No hover while the wheel moves the page under a mouse at rest (session
 * 74; since session 77 for the browser's own scroll).
 *
 * As the page moves, the browser asks again what lies under the mouse, also
 * under a mouse that stands still. So every link that slides under it is
 * hovered for a moment: its hover look starts and stops, and the browser
 * tells its own window which address to show for the link. On the laptop of
 * the measurement that costs frames. Under Lenis (until session 76) a page
 * of nothing but links showed 90 % of its frames on time, the same page
 * without the links 99 % (scripts/measure-scroll.mjs); under the browser's
 * own scroll `/referenzen` gave 30 and 35 jerks in two passes with hover,
 * 22 and 11 with the content out of the mouse's reach
 * (scripts/measure-wheel.mjs, session 77).
 *
 * While the wheel moves the page under a mouse at rest, <html> carries
 * data-gliding (from the first notch until the page stands), and
 * globals.css lays a clear sheet over the moving content (main, footer):
 * nothing there is hovered. One element comes and goes; taking
 * pointer-events from main and footer, as until session 77, made the
 * browser work out every element of the page anew at each turn of the
 * wheel, and under its own scroll that cost more frames than it saved.
 * The hold lasts until the page stands (STILL), also through the slow end of the browser's smooth scroll
 * and the pauses of the wheel: a hover that comes back while the page
 * still moves costs the same frames. A real move of the mouse or a press
 * lifts it at once. The header and the bars do not move with the page and
 * stay as they are. A finger or a pen moves the page by itself and is
 * left alone.
 *
 * A press during the hold lands behind the content, so the click that
 * follows it would miss the link or button under the mouse. It is passed
 * on to what lies there (clickAgain) — when the same thing lies there at
 * the press and at the release. The page may go on under a pressed button;
 * a press on one thing and a release on another is no click, here as for
 * the browser. While a button is down, the hold stays off.
 */

/** On <html> while the hold is on. */
export const GLIDING = "data-gliding";

/** For this long after a real move, hover follows the mouse. In ms. */
export const MOUSE_REST = 200;

/** Without a scroll event for this long, the page stands. In ms. */
export const STILL = 150;

/** What a press focuses; the click passed on focuses it as well. */
const FOCUSABLE =
  "a[href], button, input, select, textarea, summary, [tabindex]";

/** What the hold works with; tests pass stand-ins. */
export type GlideParts = {
  /** <html>: carries data-gliding. */
  root: Pick<HTMLElement, "setAttribute" | "removeAttribute">;
  /** The window: it hears the mouse before the page does, and the scroll. */
  target: Pick<Window, "addEventListener" | "removeEventListener">;
  /** The clock, in ms. */
  now: () => number;
  /** Runs `run` after `ms` milliseconds; the returned function cancels it. */
  later: (run: () => void, ms: number) => () => void;
  /** The element at a point of the window. */
  elementAt: (x: number, y: number) => Element | null;
  /** Gives a click to the element it was meant for (clickAgain). */
  passOn: (click: MouseEvent, meant: Element) => void;
};

/**
 * Holds hover back while the page moves under a mouse at rest. Returns the
 * clean-up, which also lifts a hold that is on.
 */
export function holdHoverWhileGliding(parts: GlideParts): () => void {
  const { root, target, now, later, elementAt, passOn } = parts;
  let held = false;
  let down = false;
  /** The last pointer was a mouse (or none was seen yet). */
  let mouse = true;
  let cancelStill = () => {};
  /** What lay under the mouse at a press of the main button in the hold. */
  let pressed: Element | null = null;
  let lastMove = Number.NEGATIVE_INFINITY;
  let place: { x: number; y: number } | null = null;

  const release = () => {
    cancelStill();
    cancelStill = () => {};
    if (!held) return;
    held = false;
    root.removeAttribute(GLIDING);
  };

  // The wheel starts the hold: only it moves the page under a mouse at
  // rest. A jump to a link, the keyboard or a script scroll the page too,
  // and the mouse may want what lies under it right after (a click a test
  // or a person makes at once).
  const onWheel = () => {
    if (held || !mouse || down || now() - lastMove < MOUSE_REST) return;
    held = true;
    root.setAttribute(GLIDING, "");
    cancelStill();
    cancelStill = later(release, STILL);
  };

  // The page moves on after the last notch (the browser's smooth scroll):
  // the hold lasts until it stands, STILL ms after the last scroll.
  const onScroll = () => {
    if (!held) return;
    cancelStill();
    cancelStill = later(release, STILL);
  };

  const onMove = (event: PointerEvent) => {
    mouse = event.pointerType === "mouse";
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
    mouse = event.pointerType === "mouse";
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

  // Passive: it never holds up the scroll.
  target.addEventListener("wheel", onWheel, { passive: true });
  target.addEventListener("scroll", onScroll, { passive: true });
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
    target.removeEventListener("wheel", onWheel);
    target.removeEventListener("scroll", onScroll);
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
