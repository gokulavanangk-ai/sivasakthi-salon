"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { loadGsap, prefersReducedMotion } from "@/lib/gsap";

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    if (prefersReducedMotion()) return;

    let lenis: {
      raf: (t: number) => void;
      destroy: () => void;
      on: (event: string, cb: () => void) => void;
    } | null = null;
    let rafId = 0;
    let cancelled = false;

    void Promise.all([import("@studio-freight/lenis"), loadGsap()]).then(
      ([{ default: Lenis }, { ScrollTrigger }]) => {
        if (cancelled) return;

        lenis = new Lenis({
          duration: 1.1,
          smoothWheel: true,
          wheelMultiplier: 0.9,
          touchMultiplier: 1,
        });

        lenis.on("scroll", ScrollTrigger.update);

        const raf = (time: number) => {
          lenis?.raf(time);
          rafId = requestAnimationFrame(raf);
        };
        rafId = requestAnimationFrame(raf);
      }
    );

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (lenis) lenis.destroy();
    };
  }, [pathname]);

  return <>{children}</>;
}
