import { describe, expect, it } from "vitest";
import { isPopulated, populated } from "@/lib/relations";
import { logoWordOf, paragraphs } from "@/lib/text";
import { toVisual, VISUAL_MOTIFS } from "@/lib/visuals";

/** A populated document of a relation, as Payload returns it. */
const doc = (id: number) => ({ id, title: `Referenz ${id}` });

describe("isPopulated / populated", () => {
  it("tells a populated document from an id", () => {
    expect(isPopulated(doc(1))).toBe(true);
    expect(isPopulated(4)).toBe(false);
    expect(isPopulated(null)).toBe(false);
    expect(isPopulated(undefined)).toBe(false);
  });

  it("keeps only populated documents, in order", () => {
    const first = doc(1);
    const second = doc(2);
    expect(populated([first, 7, null, second])).toEqual([first, second]);
    expect(populated(null)).toEqual([]);
  });
});

describe("toVisual", () => {
  it("keeps every motif the code draws", () => {
    for (const motif of VISUAL_MOTIFS) {
      expect(toVisual(motif)).toBe(motif);
    }
  });

  it("is null for an empty field and a key the code does not draw", () => {
    expect(toVisual(null)).toBeNull();
    expect(toVisual(undefined)).toBeNull();
    expect(toVisual("")).toBeNull();
    expect(toVisual("sofa")).toBeNull();
    expect(toVisual("Kueche")).toBeNull();
  });
});

describe("paragraphs", () => {
  it("splits at empty lines and keeps single line breaks", () => {
    expect(paragraphs("Erster Satz.\nNoch dazu.\n\nZweiter Absatz.")).toEqual([
      "Erster Satz.\nNoch dazu.",
      "Zweiter Absatz.",
    ]);
  });

  it("handles Windows line breaks, blank lines with spaces and empty text", () => {
    expect(paragraphs("Eins.\r\n  \r\nZwei.\n\n\n\nDrei.")).toEqual([
      "Eins.",
      "Zwei.",
      "Drei.",
    ]);
    expect(paragraphs("")).toEqual([]);
    expect(paragraphs(null)).toEqual([]);
  });
});

describe("logoWordOf", () => {
  const name = "Schreinerei Tannrieder";

  it("takes the logo word from its own field", () => {
    expect(logoWordOf({ name, logoWord: "Tannrieder" })).toBe("Tannrieder");
    expect(logoWordOf({ name, logoWord: " Tannrieder " })).toBe("Tannrieder");
  });

  it("shows the company name while the field is empty", () => {
    expect(logoWordOf({ name, logoWord: null })).toBe(name);
    expect(logoWordOf({ name, logoWord: "  " })).toBe(name);
    expect(logoWordOf({ name })).toBe(name);
  });
});
