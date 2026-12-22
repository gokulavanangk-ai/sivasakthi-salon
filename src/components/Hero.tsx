"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { defaultHeroBanner, overlayOpacity, type HeroBanner } from "@/data/hero";
import { heroContent, siteConfig } from "@/data/site";
import { EASE_EDITORIAL, loadGsap, MOTION_MEDIA } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { Container } from "./Container";
import { Button } from "./ui";

export function Hero({ banner = defaultHeroBanner }: { banner?: HeroBanner }) {
  const desktopImage = banner.desktopImageUrl || defaultHeroBanner.desktopImageUrl;
  const root = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion || !root.current) return;

    let cancelled = false;
    let ctx: { revert: () => void } | undefined;
    let mm: gsap.MatchMedia | undefined;

    void loadGsap().then(({ gsap }) => {
      if (cancelled || !root.current) return;

      ctx = gsap.context(() => {
        gsap.fromTo(
          ".hero-bg-media",
          { scale: 1.15 },
          {
            scale: 1,
            duration: 1.6,
            ease: EASE_EDITORIAL,
            clearProps: "transform",
          }
        );

        const tl = gsap.timeline({ defaults: { ease: EASE_EDITORIAL } });

        tl.fromTo(
          ".hero-eyebrow",
          { y: 20, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.8, clearProps: "transform" },
          0.15
        )
          .fromTo(
            ".hero-line",
            { yPercent: 105, opacity: 0 },
            {
              yPercent: 0,
              opacity: 1,
              duration: 1,
              stagger: 0.12,
              clearProps: "transform",
            },
            0.25
          )
          .fromTo(
            ".hero-sub",
            { y: 24, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.85, clearProps: "transform" },
            "-=0.35"
          )
          .fromTo(
            ".hero-cta",
            { y: 20, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.75,
              stagger: 0.1,
              clearProps: "transform",
            },
            "-=0.55"
          )
          .fromTo(
            ".hero-meta",
            { y: 16, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.75,
              stagger: 0.08,
              clearProps: "transform",
            },
            "-=0.5"
          );
      }, root);

      mm = gsap.matchMedia();
      mm.add(
        `${MOTION_MEDIA.desktop} and ${MOTION_MEDIA.noPreference}`,
        () => {
          gsap.to(".hero-bg-parallax", {
            yPercent: 12,
            ease: "none",
            scrollTrigger: {
              trigger: root.current,
              start: "top top",
              end: "bottom top",
              scrub: true,
            },
          });
        }
      );
    });

    return () => {
      cancelled = true;
      mm?.revert();
      ctx?.revert();
    };
  }, [reducedMotion]);

  return (
    <section
      ref={root}
      id="top"
      className="relative min-h-[100svh] w-full flex flex-col justify-end overflow-hidden bg-ink text-background pt-28 md:pt-36 pb-10 md:pb-14"
      aria-labelledby="hero-heading"
    >
      <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="hero-bg-parallax absolute inset-[-6%] h-[112%] w-[112%]">
          <div className="hero-bg-media relative h-full w-full">
            <Image
              src={desktopImage}
              alt={banner.altText}
              fill
              priority
              sizes="100vw"
              className={`object-cover object-center ${banner.mobileImageUrl ? "hidden md:block" : ""}`}
            />
            {banner.mobileImageUrl ? <Image src={banner.mobileImageUrl} alt={banner.altText} fill priority sizes="100vw" className="object-cover object-center md:hidden" /> : null}
          </div>
        </div>
        <div className="absolute inset-0 bg-ink transition-opacity" style={{ opacity: banner.overlayEnabled ? overlayOpacity[banner.overlayStrength] : 0 }} />

      </div>

      <Container className="relative z-10">
        <div className="layout-grid items-end gap-y-10">
          <div className="col-span-4 md:col-span-9">
            <p className="hero-eyebrow inline-flex items-center gap-4 text-[11px] md:text-[12px] font-medium tracking-[0.22em] uppercase text-background/85 mb-5 md:mb-6">
              <span
                className="inline-block h-px w-8 bg-accent"
                aria-hidden="true"
              />
              {heroContent.eyebrow}
            </p>

            <h1
              id="hero-heading"
              lang="ta"
              className="font-tamil font-bold text-[clamp(2.5rem,6.4vw,5.6rem)] leading-[1.15] text-background mb-5 md:mb-7"
            >
              <span className="block overflow-hidden">
                <span className="hero-line block">
                  {heroContent.taglineTamil}
                </span>
              </span>
            </h1>

            <p className="hero-sub font-display text-[clamp(1.25rem,2.4vw,1.9rem)] tracking-[0.04em] text-accent mb-4">
              {siteConfig.brand}
            </p>

            <p className="hero-sub text-[15px] md:text-[17px] leading-[1.8] text-background/85 max-w-[580px] mb-8 md:mb-10">
              {heroContent.subline}
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <div className="hero-cta">
                <Button
                  href={siteConfig.phoneHref}
                  variant="accent"
                  size="lg"
                  aria-label={`Call to book at ${siteConfig.phoneDisplay}`}
                >
                  {heroContent.primaryCtaLabel}
                </Button>
              </div>
              <div className="hero-cta">
                <Button
                  href={siteConfig.whatsappHref}
                  external
                  variant="outline"
                  size="lg"
                  className="text-background border-background/40 hover:bg-background hover:text-ink hover:border-background"
                  aria-label={`Message on WhatsApp at ${siteConfig.phoneDisplay}`}
                >
                  {heroContent.secondaryCtaLabel}
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 md:mt-16 pt-6 border-t border-background/15 layout-grid gap-y-5">
          <div className="hero-meta col-span-4 md:col-span-5">
            <p className="text-[10px] tracking-[0.22em] uppercase text-background/65 mb-1.5">
              Address
            </p>
            <p className="text-[13px] text-background/90">{siteConfig.address}</p>
          </div>

          <div className="hero-meta col-span-4 md:col-span-4">
            <p className="text-[10px] tracking-[0.22em] uppercase text-background/65 mb-1.5">
              Hours
            </p>
            <p className="text-[13px] text-background/90">
              {siteConfig.hoursSummary}
            </p>
          </div>

          <div className="hero-meta col-span-4 md:col-span-3 md:text-right">
            <p className="text-[10px] tracking-[0.22em] uppercase text-background/65 mb-1.5">
              Phone &amp; WhatsApp
            </p>
            <a
              href={siteConfig.phoneHref}
              className="text-[13px] text-background/90 hover:text-accent transition-colors duration-300"
            >
              {siteConfig.phoneDisplay}
            </a>
          </div>
        </div>
      </Container>
    </section>
  );
}
