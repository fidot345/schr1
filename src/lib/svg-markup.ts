import { Fragment, isValidElement, type ReactNode } from "react";

/**
 * SVG markup of a tree of plain elements and function components, as a
 * string: what renderToStaticMarkup gives for a drawing, without
 * react-dom/server, which Next.js does not allow in a route handler or a
 * server component. Enough for the drawings in src/components/visuals/:
 * no hooks, no context, no state; props become attributes (className as
 * class, strokeWidth as stroke-width), text is escaped. Two siblings with
 * the same key stop it, as they would confuse React.
 */
export function svgMarkup(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") {
    return "";
  }
  if (typeof node === "string" || typeof node === "number") {
    return escapeText(String(node));
  }
  if (Array.isArray(node)) {
    // As React on the page would: siblings from a list need keys of their
    // own, or a part drawn twice would be lost there.
    const keys = node
      .filter((child) => isValidElement(child) && child.key !== null)
      .map((child) => (child as { key: string }).key);
    if (new Set(keys).size !== keys.length) {
      throw new Error(
        `svgMarkup: two siblings share a key (${keys.join(", ")})`,
      );
    }
    return node.map(svgMarkup).join("");
  }
  if (!isValidElement<Record<string, unknown>>(node)) {
    throw new Error("svgMarkup draws elements, text and numbers only");
  }
  const { type, props } = node;
  const children = props.children as ReactNode;
  if (type === Fragment) {
    return svgMarkup(children);
  }
  if (typeof type === "function") {
    return svgMarkup((type as (props: unknown) => ReactNode)(props));
  }
  if (typeof type !== "string") {
    throw new Error("svgMarkup draws elements and function components only");
  }

  const attributes = Object.entries(props)
    .filter(
      ([name, value]) =>
        name !== "children" &&
        value !== undefined &&
        value !== null &&
        value !== false,
    )
    .map(([name, value]) => {
      if (typeof value === "object" || typeof value === "function") {
        throw new Error(`svgMarkup: ${name} is not an attribute`);
      }
      return ` ${attributeName(name)}="${escapeText(String(value))}"`;
    })
    .join("");
  const inner = svgMarkup(children);
  return inner === ""
    ? `<${type}${attributes}/>`
    : `<${type}${attributes}>${inner}</${type}>`;
}

/** SVG attributes that keep their capitals. */
const CAMEL_CASE = new Set([
  "viewBox",
  "preserveAspectRatio",
  "gradientUnits",
  "gradientTransform",
]);

const attributeName = (name: string): string =>
  name === "className"
    ? "class"
    : CAMEL_CASE.has(name)
      ? name
      : name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

const escapeText = (text: string): string =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
