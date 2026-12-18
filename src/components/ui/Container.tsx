import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** Page width 1440px with the fluid side margin, 20px to 56px (--spacing-gutter). */
export function Container({ className, ...rest }: ComponentProps<"div">) {
  return (
    <div className={cn("mx-auto max-w-page px-gutter", className)} {...rest} />
  );
}
