"use client";

import { useEffect, useRef } from "react";
import { tickerItems } from "@/data/site";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { loadGsap } from "@/lib/gsap";

export function Ticker() {
  const trackRef = useRef<HTMLDivElement>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion || !trackRef.current) return;

    let cancelled = false;
    let tween: gsap.core.Tween | null = null;

    void loadGsap().then(({ gsap }) => {
      if (cancelled || !trackRef.current) return;
      tween = gsap.to(trackRef.current, {
        xPercent: -50,
        duration: 30,
        ease: "none",
        repeat: -1,
      });
      tweenRef.current = tween;
    });

    return () => {
      cancelled = true;
      tween?.kill();
      tweenRef.current = null;
    };
  }, [reducedMotion]);

  const handleSpeedChange = (timeScale: number) => {
    if (reducedMotion || !tweenRef.current) return;
    void loadGsap().then(({ gsap }) => {
      if (!tweenRef.current) return;
      gsap.to(tweenRef.current, {
        timeScale,
        duration: 0.5,
        ease: "power2.out",
        overwrite: true,
      });
    });
  };

  return (
    <section
      aria-label="Men’s grooming services ticker"
      className="relative w-full h-[76px] md:h-[92px] bg-ink border-y border-background/10 overflow-hidden flex items-center"
      onMouseEnter={() => handleSpeedChange(0.3)}
      onMouseLeave={() => handleSpeedChange(1)}
      onFocus={() => handleSpeedChange(0.3)}
      onBlur={() => handleSpeedChange(1)}
    >
      <div
        ref={trackRef}
        className={`flex shrink-0 items-center ${
          reducedMotion
            ? "overflow-x-auto w-full px-5"
            : "w-max will-change-transform"
        }`}
      >
        <ul className="flex shrink-0 items-center gap-10 md:gap-14 pr-10 md:pr-14">
          {tickerItems.map((label) => (
            <li key={label} className="flex shrink-0 items-center gap-6 md:gap-8">
              <span className="font-display text-[1.45rem] md:text-[1.9rem] tracking-[0.04em] text-background whitespace-nowrap leading-none">
                {label}
              </span>
              <span
                className="h-1.5 w-1.5 rounded-full bg-accent shrink-0"
                aria-hidden="true"
              />
            </li>
          ))}
        </ul>

        {!reducedMotion ? (
          <ul
            aria-hidden="true"
            className="flex shrink-0 items-center gap-10 md:gap-14 pr-10 md:pr-14"
          >
            {tickerItems.map((label) => (
              <li
                key={`dup-${label}`}
                className="flex shrink-0 items-center gap-6 md:gap-8"
              >
                <span className="font-display text-[1.45rem] md:text-[1.9rem] tracking-[0.04em] text-background whitespace-nowrap leading-none">
                  {label}
                </span>
                <span
                  className="h-1.5 w-1.5 rounded-full bg-accent shrink-0"
                  aria-hidden="true"
                />
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
