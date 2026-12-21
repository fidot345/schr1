import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { type AppHref, AppLink } from "./AppLink";
import { ArrowIcon } from "./icons";

/*
 * Buttons of the look «Werkstatt im Licht»: square, a hair line as a
 * frame, the label in the label step (15px, medium). Sizes: 52px, 48px in
 * the header, 44px for the "Menü" button. The colour answers the hover
 * softly (soft-colors in globals.css); the focus ring comes from the base
 * styles.
 *
 * primary:   filled Tannengrün with paper text, the main action; the
 *            darker green on hover (decision 15, session 79: until then
 *            filled ink)
 * secondary: a Feldrand frame on paper, the second action next to it;
 *            filled ink on hover
 * light:     filled paper, the main action on a dark band and on the
 *            first screen; Tannengrün on hover
 * bar:       the request button of the header, in the colours the header
 *            has at the moment (HeaderBar, --bar-action-*): Tannengrün on
 *            paper, paper over the dark first screen
 * text:      the same height, no frame, underlined, for quiet actions
 * menu:      the "Menü" button of the phone header: no frame, always 44px
 *            high, in the header's colour
 */
export type ButtonVariant =
  "primary" | "secondary" | "light" | "bar" | "text" | "menu";
export type ButtonSize = "default" | "header";

type StyleProps = {
  variant?: ButtonVariant;
  /** default 52px, header 48px (the menu variant is always 44px). */
  size?: ButtonSize;
  /** Takes the whole width of its row. */
  fullWidth?: boolean;
  /** An icon from ui/icons, placed before the label. */
  icon?: ReactNode;
  /** The thin arrow after the label: "go on". */
  arrow?: boolean;
  className?: string;
};

const BASE =
  "inline-flex cursor-pointer items-center justify-center gap-3.5 rounded text-label no-underline [&>svg]:shrink-0";

const HEIGHT: Record<ButtonSize, string> = {
  default: "min-h-13",
  header: "min-h-12",
};

/** The side padding: 28px, in the header 22px; none without a frame. */
const PADDING: Record<ButtonVariant, Record<ButtonSize, string>> = {
  primary: { default: "px-7 py-3", header: "px-5.5 py-2" },
  secondary: { default: "px-7 py-3", header: "px-5.5 py-2" },
  light: { default: "px-7 py-3", header: "px-5.5 py-2" },
  bar: { default: "px-7 py-3", header: "px-5.5 py-2" },
  text: { default: "px-0", header: "px-0" },
  menu: { default: "px-0", header: "px-0" },
};

const LOOK: Record<ButtonVariant, string> = {
  primary:
    "border border-tannengruen bg-tannengruen text-papier hover:border-tannengruen-dunkel hover:bg-tannengruen-dunkel hover:text-papier",
  secondary:
    "border border-feldrand text-graphit hover:border-graphit hover:bg-graphit hover:text-papier",
  light:
    "border border-papier bg-papier text-graphit hover:border-tannengruen hover:bg-tannengruen hover:text-papier",
  bar: "border border-(--bar-action) bg-(--bar-action) text-(--bar-action-ink) hover:border-(--bar-action-hover) hover:bg-(--bar-action-hover) hover:text-(--bar-action-hover-ink)",
  text: "text-graphit underline decoration-feldrand hover:text-tannengruen-dunkel hover:decoration-current",
  menu: "min-h-11 text-(--bar-ink) hover:text-(--bar-ink)",
};

/** The classes of a button, for the rare element that cannot be a Button. */
export function buttonClassName({
  variant = "primary",
  size = "default",
  fullWidth = false,
  className,
}: Pick<StyleProps, "variant" | "size" | "fullWidth" | "className"> = {}) {
  return cn(
    BASE,
    variant === "menu" ? undefined : HEIGHT[size],
    PADDING[variant][size],
    LOOK[variant],
    fullWidth && "w-full",
    className,
  );
}

type ButtonProps = StyleProps &
  Omit<ComponentProps<"button">, "className" | "children"> & {
    children: ReactNode;
  };

/** A button that does something on the page. For navigation use ButtonLink. */
export function Button({
  variant,
  size,
  fullWidth,
  icon,
  arrow = false,
  className,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClassName({ variant, size, fullWidth, className })}
      {...rest}
    >
      {icon}
      {children}
      {arrow ? <ArrowIcon /> : null}
    </button>
  );
}

type ButtonLinkProps = StyleProps &
  Omit<ComponentProps<"a">, "className" | "children" | "href"> & {
    href: AppHref;
    children: ReactNode;
  };

/** A link that looks like a button: to a page, a phone number or an anchor. */
export function ButtonLink({
  variant,
  size,
  fullWidth,
  icon,
  arrow = false,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <AppLink
      className={buttonClassName({ variant, size, fullWidth, className })}
      {...rest}
    >
      {icon}
      {children}
      {arrow ? <ArrowIcon /> : null}
    </AppLink>
  );
}
