"use client";

import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import Link from "next/link";

export type ButtonVariant = "primary" | "outline" | "accent";
export type ButtonSize = "md" | "lg";

type BaseProps = {
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  trailingIcon?: ReactNode;
};

type ButtonAsButton = BaseProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: undefined;
  };

type ButtonAsLink = BaseProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
    href: string;
    external?: boolean;
  };

export type ButtonProps = ButtonAsButton | ButtonAsLink;

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-ink text-background border-ink hover:bg-accent hover:border-accent hover:text-ink",
  outline:
    "bg-transparent text-ink border-divider-strong hover:bg-ink hover:border-ink hover:text-background",
  accent:
    "bg-accent text-ink border-accent hover:bg-transparent hover:text-accent",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: "px-8 py-4 text-[11px] min-w-[180px]",
  lg: "px-10 py-[18px] text-[12px] min-w-[220px]",
};

function ButtonLabel({
  children,
  trailingIcon,
}: {
  children: ReactNode;
  trailingIcon?: ReactNode;
}) {
  return (
    <>
      <span className="btn-roll-track">
        <span className="btn-roll-label btn-roll-label--primary">
          {children}
        </span>
        <span
          className="btn-roll-label btn-roll-label--clone"
          aria-hidden="true"
        >
          {children}
        </span>
      </span>
      {trailingIcon ? (
        <span
          className="inline-flex transition-transform duration-300 group-hover:translate-x-0.5"
          aria-hidden="true"
        >
          {trailingIcon}
        </span>
      ) : null}
    </>
  );
}

/**
 * Reusable editorial button with a duplicate-label vertical slide animation
 * powered by transform only. Automatically disables slide motion under
 * `prefers-reduced-motion: reduce`.
 */
export function Button(props: ButtonProps) {
  const {
    children,
    variant = "primary",
    size = "md",
    className = "",
    trailingIcon,
  } = props;

  const classes = [
    "group inline-flex items-center justify-center gap-3 border font-semibold tracking-[0.2em] uppercase transition-colors duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]",
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    className,
  ]
    .filter(Boolean)
    .join(" ");

  if (typeof props.href === "string") {
    const {
      href,
      external = false,
      children: _children,
      variant: _variant,
      size: _size,
      className: _className,
      trailingIcon: _trailingIcon,
      ...anchorProps
    } = props;
    void _children;
    void _variant;
    void _size;
    void _className;
    void _trailingIcon;

    if (external || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
      return (
        <a
          href={href}
          className={classes}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          {...anchorProps}
        >
          <ButtonLabel trailingIcon={trailingIcon}>{children}</ButtonLabel>
        </a>
      );
    }

    return (
      <Link href={href} className={classes} {...anchorProps}>
        <ButtonLabel trailingIcon={trailingIcon}>{children}</ButtonLabel>
      </Link>
    );
  }

  const {
    type = "button",
    children: _children,
    variant: _variant,
    size: _size,
    className: _className,
    trailingIcon: _trailingIcon,
    ...buttonProps
  } = props;
  void _children;
  void _variant;
  void _size;
  void _className;
  void _trailingIcon;

  return (
    <button type={type} className={classes} {...buttonProps}>
      <ButtonLabel trailingIcon={trailingIcon}>{children}</ButtonLabel>
    </button>
  );
}
