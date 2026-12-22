import type { RefObject } from "react";

export const EASE_EDITORIAL = "power3.out";
export const EASE_CLIP = "power4.out";

export const MOTION_MEDIA = {
  desktop: "(min-width: 768px)",
  mobile: "(max-width: 767px)",
  reducedMotion: "(prefers-reduced-motion: reduce)",
  noPreference: "(prefers-reduced-motion: no-preference)",
} as const;

type GsapModule = typeof import("gsap");
type ScrollTriggerModule = typeof import("gsap/ScrollTrigger");

type LoadedGsap = {
  gsap: GsapModule["gsap"];
  ScrollTrigger: ScrollTriggerModule["ScrollTrigger"];
};

let cachedGsap: LoadedGsap | null = null;
let pluginRegistered = false;

/**
 * Returns whether the user currently prefers reduced motion.
 * Safe to call during SSR (returns `false`).
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia(MOTION_MEDIA.reducedMotion).matches;
}

/**
 * Lazily loads GSAP and ScrollTrigger on the client and registers the plugin once.
 */
export async function loadGsap(): Promise<LoadedGsap> {
  if (cachedGsap) return cachedGsap;

  const [gsapMod, scrollTriggerMod] = await Promise.all([
    import("gsap"),
    import("gsap/ScrollTrigger"),
  ]);

  const { gsap } = gsapMod;
  const { ScrollTrigger } = scrollTriggerMod;

  if (!pluginRegistered) {
    gsap.registerPlugin(ScrollTrigger);
    pluginRegistered = true;
  }

  cachedGsap = { gsap, ScrollTrigger };
  return cachedGsap;
}

/**
 * Runs a GSAP animation setup inside a scoped context with automatic
 * reduced-motion bailout and async cleanup support.
 */
export function createMotionContext(
  scope: RefObject<Element | null>,
  setup: (lib: LoadedGsap) => void
): () => void {
  if (typeof window === "undefined" || prefersReducedMotion()) {
    return () => {};
  }

  let cancelled = false;
  let ctx: { revert: () => void } | undefined;

  void loadGsap().then((lib) => {
    if (cancelled || !scope.current) return;
    ctx = lib.gsap.context(() => {
      setup(lib);
    }, scope);
  });

  return () => {
    cancelled = true;
    ctx?.revert();
  };
}

export type RevealLinesOptions = {
  duration?: number;
  stagger?: number;
  delay?: number;
  trigger?: Element | string | null;
  start?: string;
  once?: boolean;
};

/**
 * Animates masked heading/text lines using transform and opacity only.
 */
export function revealLines(
  gsap: LoadedGsap["gsap"],
  targets: gsap.TweenTarget,
  options: RevealLinesOptions = {}
): gsap.core.Tween {
  const {
    duration = 1,
    stagger = 0.1,
    delay = 0,
    trigger,
    start = "top 82%",
    once = true,
  } = options;

  return gsap.fromTo(
    targets,
    { yPercent: 105, opacity: 0 },
    {
      yPercent: 0,
      opacity: 1,
      duration,
      stagger,
      delay,
      ease: EASE_EDITORIAL,
      clearProps: "transform",
      ...(trigger
        ? {
            scrollTrigger: {
              trigger,
              start,
              once,
            },
          }
        : {}),
    }
  );
}

export type ClipDirection = "bottom" | "top" | "left" | "right";

const CLIP_FROM: Record<ClipDirection, string> = {
  bottom: "inset(100% 0% 0% 0%)",
  top: "inset(0% 0% 100% 0%)",
  left: "inset(0% 100% 0% 0%)",
  right: "inset(0% 0% 0% 100%)",
};

export type RevealClipImageOptions = {
  direction?: ClipDirection;
  duration?: number;
  delay?: number;
  scaleFrom?: number;
  trigger?: Element | string | null;
  start?: string;
  once?: boolean;
};

/**
 * Animates an image wrapper using clip-path and subtle scale settle only.
 */
export function revealClipImage(
  gsap: LoadedGsap["gsap"],
  frame: Element | string,
  image: Element | string | null,
  options: RevealClipImageOptions = {}
): gsap.core.Timeline {
  const {
    direction = "bottom",
    duration = 1.15,
    delay = 0,
    scaleFrom = 1.06,
    trigger = frame,
    start = "top 82%",
    once = true,
  } = options;

  const tl = gsap.timeline({
    delay,
    scrollTrigger: trigger
      ? {
          trigger,
          start,
          once,
        }
      : undefined,
  });

  tl.fromTo(
    frame,
    { clipPath: CLIP_FROM[direction] },
    {
      clipPath: "inset(0% 0% 0% 0%)",
      duration,
      ease: EASE_CLIP,
    }
  );

  if (image) {
    tl.fromTo(
      image,
      { scale: scaleFrom },
      {
        scale: 1,
        duration: duration * 1.1,
        ease: EASE_EDITORIAL,
        clearProps: "transform",
      },
      0
    );
  }

  return tl;
}
