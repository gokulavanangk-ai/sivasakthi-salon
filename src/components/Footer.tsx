"use client";

import { useEffect, useRef } from "react";
import { navItems, siteConfig } from "@/data/site";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { createMotionContext, EASE_EDITORIAL } from "@/lib/gsap";
import { Container } from "./Container";
import { Grid } from "./ui";

export function Footer() {
  const root = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) return;

    return createMotionContext(root, ({ gsap }) => {
      gsap.fromTo(
        ".footer-letter",
        { yPercent: 105, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.85,
          stagger: 0.05,
          ease: EASE_EDITORIAL,
          clearProps: "transform",
          scrollTrigger: {
            trigger: ".footer-wordmark",
            start: "top 88%",
            once: true,
          },
        }
      );
    });
  }, [reducedMotion]);

  const letters = Array.from(siteConfig.shortBrand);

  return (
    <footer
      ref={root}
      className="bg-[#0A0A09] text-background pt-16 md:pt-24 pb-8 border-t border-background/10 overflow-hidden"
    >
      <Container>
        <Grid className="gap-y-12 pb-14 md:pb-20 border-b border-background/10">
          <div className="col-span-4 md:col-span-4">
            <p className="text-[11px] font-medium tracking-[0.22em] uppercase text-accent mb-3">
              {siteConfig.categoryLine}
            </p>
            <p className="font-tamil text-[1.15rem] text-background/90 mb-4">
              {siteConfig.taglineTamil}
            </p>
            <p className="text-[14px] leading-[1.8] text-background/70 max-w-[340px]">
              {siteConfig.address}
            </p>
            <a
              href={siteConfig.mapsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.2em] uppercase text-accent hover:text-background transition-colors duration-300"
            >
              Directions <span aria-hidden="true">↗</span>
            </a>
          </div>

          <div className="col-span-2 md:col-span-2 md:col-start-6">
            <p className="text-[10px] font-medium tracking-[0.22em] uppercase text-background/60 mb-5">
              Navigate
            </p>
            <ul className="space-y-3">
              {navItems.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="text-[14px] text-background/80 hover:text-accent transition-colors duration-300"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-span-2 md:col-span-3">
            <p className="text-[10px] font-medium tracking-[0.22em] uppercase text-background/60 mb-5">
              Hours
            </p>
            <ul className="space-y-2 text-[13px]">
              {siteConfig.hours.map((h) => (
                <li
                  key={h.day}
                  className="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4 max-w-[260px]"
                >
                  <span className="text-background/65">{h.day}</span>
                  <span
                    className={
                      h.closed ? "text-accent font-medium" : "text-background/90"
                    }
                  >
                    {h.hours}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-span-4 md:col-span-2">
            <p className="text-[10px] font-medium tracking-[0.22em] uppercase text-background/60 mb-5">
              Contact
            </p>
            <ul className="space-y-3 text-[14px] leading-[1.7]">
              <li>
                <a
                  href={siteConfig.phoneHref}
                  className="text-background/85 hover:text-accent transition-colors duration-300"
                >
                  {siteConfig.phoneDisplay}
                </a>
              </li>
              <li>
                <a
                  href={siteConfig.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-background/85 hover:text-accent transition-colors duration-300"
                >
                  WhatsApp ↗
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${siteConfig.email}`}
                  className="text-background/85 hover:text-accent transition-colors duration-300 break-words"
                >
                  {siteConfig.email}
                </a>
              </li>
            </ul>
          </div>
        </Grid>

        <div className="footer-wordmark pt-10 md:pt-14 pb-8 md:pb-12 overflow-hidden">
          <p
            aria-label={siteConfig.brand}
            className="font-display text-[clamp(3.6rem,17vw,15.5rem)] leading-[0.84] tracking-[0.02em] text-background select-none whitespace-nowrap flex justify-center"
          >
            {letters.map((char, index) => (
              <span
                key={`${index}-${char}`}
                className="inline-block overflow-hidden"
                aria-hidden="true"
              >
                <span className="footer-letter inline-block">{char}</span>
              </span>
            ))}
          </p>
        </div>

        <div className="pt-6 border-t border-background/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <p className="text-[11px] tracking-[0.14em] text-background/60 uppercase">
            © {new Date().getFullYear()} {siteConfig.brand}. All rights reserved.
          </p>
          <p className="text-[11px] tracking-[0.14em] text-background/60 uppercase">
            {siteConfig.city}, Rosalpatti
          </p>
        </div>
      </Container>
    </footer>
  );
}
