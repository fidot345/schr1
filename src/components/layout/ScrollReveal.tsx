"use client";

/*
 * Client component: which blocks are in the window is known only in the
 * browser. It renders nothing; without it every block simply stands.
 */

import { useEffect } from "react";
import { watchReveals } from "@/lib/reveal";

/**
 * Lets the blocks of every page appear once as they scroll into view,
 * AGENTS.md rule 13 (src/lib/reveal.ts).
 */
export function ScrollReveal() {
  useEffect(() => watchReveals(), []);
  return null;
}
