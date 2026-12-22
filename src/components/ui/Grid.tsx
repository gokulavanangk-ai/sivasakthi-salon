import type { ReactNode } from "react";

export type GridProps = {
  children: ReactNode;
  className?: string;
  as?: "div" | "ul" | "ol";
};

/**
 * Shared responsive grid: 4 columns on mobile, 12 columns on desktop.
 */
export function Grid({ children, className = "", as: Tag = "div" }: GridProps) {
  return <Tag className={`layout-grid ${className}`}>{children}</Tag>;
}
