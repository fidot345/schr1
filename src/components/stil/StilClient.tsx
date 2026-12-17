"use client";

/*
 * Client components of the style page: the switch of the font pairs and
 * the reveal need the browser (a click, the window, the layout of the
 * lines).
 */

import { type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import styles from "./stil.module.css";
import type { PairId } from "./tokens";

type PairSwitchProps = {
  /** The pair the server rendered, from the address. */
  initial: PairId;
  /** The id of the page's root, which carries `data-pair`. */
  rootId: string;
  label: string;
  pairs: readonly { id: PairId; name: string; fonts: string }[];
};

/**
 * Switches the whole page between the two font pairs and keeps the choice
 * in the address (`?pair=2`), so a link or a reload shows the same pair.
 */
export function PairSwitch({ initial, rootId, label, pairs }: PairSwitchProps) {
  const [pair, setPair] = useState<PairId>(initial);

  const choose = (id: PairId) => {
    setPair(id);
    document.getElementById(rootId)?.setAttribute("data-pair", id);
    const url = new URL(window.location.href);
    url.searchParams.set("pair", id);
    window.history.replaceState(null, "", url);
  };

  return (
    <fieldset className={styles.pairSwitch}>
      <legend className={styles.srOnly}>{label}</legend>
      {pairs.map(({ id, name, fonts }) => (
        <button
          key={id}
          type="button"
          aria-pressed={pair === id}
          aria-label={`${name}: ${fonts}`}
          title={`${name}: ${fonts}`}
          className={styles.pairButton}
          onClick={() => choose(id)}
        >
          {id}
        </button>
      ))}
    </fieldset>
  );
}

/** Gives the words of each line of a heading the number of their line. */
const numberLines = (root: HTMLElement) => {
  let line = -1;
  let top = Number.NaN;
  for (const word of root.querySelectorAll<HTMLElement>("[data-word]")) {
    if (word.offsetTop !== top) {
      top = word.offsetTop;
      line++;
    }
    word.firstElementChild instanceof HTMLElement &&
      word.firstElementChild.style.setProperty("--row", String(line));
  }
};

type RevealProps = {
  children: ReactNode;
  className?: string;
  /** With a label, a button plays the reveal again. */
  replayLabel?: string;
};

/**
 * Plays the reveal of what is inside once, when a quarter of it has come
 * into the window: headings rise by lines, photographs open, the rest
 * follows. The content is hidden only after this script has run, so
 * without JavaScript it is simply there; with reduced motion nothing
 * is hidden and nothing moves.
 */
export function Reveal({ children, className, replayLabel }: RevealProps) {
  const root = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"wait" | "go" | null>(null);

  useEffect(() => {
    const element = root.current;
    if (
      !element ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    numberLines(element);
    setState("wait");
    const seen = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setState("go");
          seen.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    seen.observe(element);
    return () => seen.disconnect();
  }, []);

  const replay = () => {
    if (!root.current) return;
    numberLines(root.current);
    setState("wait");
    // Two frames: the browser must have drawn the hidden state first.
    requestAnimationFrame(() => requestAnimationFrame(() => setState("go")));
  };

  return (
    <div ref={root} data-reveal={state ?? undefined} className={className}>
      {children}
      {replayLabel ? (
        <button
          type="button"
          className={cn(styles.button, styles.buttonQuiet)}
          onClick={replay}
          style={{ justifySelf: "start" }}
        >
          {replayLabel}
        </button>
      ) : null}
    </div>
  );
}
