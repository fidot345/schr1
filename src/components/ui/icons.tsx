import type { ReactNode } from "react";

/*
 * The icons of the mockup: inline SVG, 24 x 24 box, 2px line, round ends,
 * the color of the surrounding text (currentColor). Decorative: the text next
 * to an icon says what it means, so they are hidden from assistive technology.
 */

type IconProps = {
  /** Width and height in px. 20 in buttons and forms, 22 in lists. */
  size?: number;
  className?: string;
};

type IconFrameProps = IconProps & { children: ReactNode };

function IconFrame({ size = 20, className, children }: IconFrameProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  );
}

export function PhoneIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />
    </IconFrame>
  );
}

export function MenuIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </IconFrame>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </IconFrame>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <path d="M9 6l6 6-6 6" />
    </IconFrame>
  );
}

export function ErrorIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 7v6" />
      <path d="M12 17h.01" />
    </IconFrame>
  );
}

/**
 * The thin arrow of the look, beside the label of a button or a link: to
 * the right for "go on", down for a jump further down the page. It moves a
 * little to the right when its link is hovered (globals.css, .arrow-shift).
 */
export function ArrowIcon({
  down = false,
  className,
}: {
  down?: boolean;
  className?: string;
}) {
  return (
    <svg
      width={18}
      height={12}
      viewBox="0 0 18 12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      aria-hidden="true"
      className={["shrink-0", down ? "rotate-90" : "arrow-shift", className]
        .filter(Boolean)
        .join(" ")}
    >
      <path d="M0 6h17M12 1l5 5-5 5" />
    </svg>
  );
}
