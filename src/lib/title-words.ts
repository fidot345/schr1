/*
 * How a title is parted into words. Plain text work, with no table of the
 * display font behind it: Words is part of the 3D scene's client code
 * (WardrobeSection sets its heading with it), and what Words imports goes
 * to the browser. The widths of the letters stay on the server
 * (src/lib/display-type.ts).
 */

/** The words of a title, as Words splits them. */
export const titleWords = (text: string) =>
  text.split(/[ \t\n\r]+/).filter(Boolean);

/**
 * A word in the parts a line may break it into: after each hyphen that has
 * a letter behind it, as a browser does. "Made-to-measure" is three.
 */
export const wordParts = (word: string) => word.split(/(?<=-)(?=[^-])/);
