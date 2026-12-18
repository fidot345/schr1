"use client";

/*
 * Client component: which blocks are in the window is known only in the
 * browser. It renders nothing; without it every block simply stands.
 */

import { useEffect } from "react";
import { labChoice } from "@/lib/perf-lab";
import { watchReveals } from "@/lib/reveal";

/**
 * Lets the blocks of every page appear once as they scroll into view,
 * AGENTS.md rule 13 (src/lib/reveal.ts).
 */
export function ScrollReveal() {
  useEffect(() => {
    // Without the script every block simply stands (the lab's switch).
    if (!labChoice().reveal) return;
    return watchReveals();
  }, []);
  return null;
}
