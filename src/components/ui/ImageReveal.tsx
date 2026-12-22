"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import {
  createMotionContext,
  revealClipImage,
  type ClipDirection,
} from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export type ImageRevealProps = {
  src: string;
  alt: string;
  sizes: string;
  direction?: ClipDirection;
  aspectClassName?: string;
  className?: string;
  imageClassName?: string;
  duration?: number;
  delay?: number;
  scaleFrom?: number;
  start?: string;
  triggerOnScroll?: boolean;
};

/**
 * Lazy-loaded Next.js image container with a GSAP clip-path + scale entrance.
 * Renders immediately without motion when `prefers-reduced-motion` is enabled.
 */
export function ImageReveal({
  src,
  alt,
  sizes,
  direction = "bottom",
  aspectClassName = "aspect-[4/5]",
  className = "",
  imageClassName = "",
  duration = 1.15,
  delay = 0,
  scaleFrom = 1.06,
  start = "top 82%",
  triggerOnScroll = true,
}: ImageRevealProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) return;

    return createMotionContext(frameRef, ({ gsap }) => {
      if (!frameRef.current) return;
      revealClipImage(gsap, frameRef.current, imageRef.current, {
        direction,
        duration,
        delay,
        scaleFrom,
        trigger: triggerOnScroll ? frameRef.current : null,
        start,
        once: true,
      });
    });
  }, [
    delay,
    direction,
    duration,
    reducedMotion,
    scaleFrom,
    start,
    triggerOnScroll,
  ]);

  return (
    <div
      ref={frameRef}
      className={`relative overflow-hidden bg-[#D8D6D0] ${aspectClassName} ${className}`}
    >
      <div ref={imageRef} className="relative h-full w-full">
        <Image
          src={src}
          alt={alt}
          fill
          loading="lazy"
          sizes={sizes}
          className={`object-cover ${imageClassName}`}
        />
      </div>
    </div>
  );
}
