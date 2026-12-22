"use client";

import { useEffect, useRef } from "react";
import { createMotionContext, revealLines } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";

type TextTag = "h1" | "h2" | "h3" | "h4" | "p" | "div";

export type RevealTextProps = {
  lines: string[];
  as?: TextTag;
  id?: string;
  className?: string;
  lineClassName?: string;
  triggerOnScroll?: boolean;
  start?: string;
  duration?: number;
  stagger?: number;
  delay?: number;
};

/**
 * Masked editorial line reveal driven by GSAP (transform + opacity only).
 * Falls back immediately to static visible text when `prefers-reduced-motion` is enabled.
 */
export function RevealText({
  lines,
  as: Tag = "h2",
  id,
  className = "",
  lineClassName = "",
  triggerOnScroll = true,
  start = "top 84%",
  duration = 0.95,
  stagger = 0.1,
  delay = 0,
}: RevealTextProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) return;

    return createMotionContext(ref, ({ gsap }) => {
      if (!ref.current) return;
      const targets = ref.current.querySelectorAll("[data-reveal-line]");
      if (targets.length === 0) return;

      revealLines(gsap, targets, {
        duration,
        stagger,
        delay,
        trigger: triggerOnScroll ? ref.current : undefined,
        start,
        once: true,
      });
    });
  }, [delay, duration, lines, reducedMotion, stagger, start, triggerOnScroll]);

  return (
    <div ref={ref}>
      <Tag id={id} className={className}>
        {lines.map((line, index) => (
          <span key={`${index}-${line}`} className="block overflow-hidden">
            <span
              data-reveal-line
              className={`block ${lineClassName}`}
            >
              {line}
            </span>
          </span>
        ))}
      </Tag>
    </div>
  );
}
