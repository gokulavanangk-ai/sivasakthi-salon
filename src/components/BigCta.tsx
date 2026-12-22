"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { bigCtaContent, mediaAssets, siteConfig } from "@/data/site";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { EASE_EDITORIAL, loadGsap, MOTION_MEDIA } from "@/lib/gsap";
import { Container } from "./Container";
import { Button, RevealText } from "./ui";

export function BigCta() {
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
          ".big-cta-fade",
          { y: 40, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.8,
            stagger: 0.12,
            ease: EASE_EDITORIAL,
            clearProps: "transform",
            scrollTrigger: {
              trigger: root.current,
              start: "top 80%",
              once: true,
            },
          }
        );
      }, root);

      mm = gsap.matchMedia();
      mm.add(
        `${MOTION_MEDIA.desktop} and ${MOTION_MEDIA.noPreference}`,
        () => {
          if (!root.current) return;
          const items =
            root.current.querySelectorAll<HTMLElement>("[data-parallax-speed]");
          items.forEach((item) => {
            const speed = Number(item.dataset.parallaxSpeed ?? "0");
            gsap.to(item, {
              y: speed,
              ease: "none",
              scrollTrigger: {
                trigger: root.current,
                start: "top bottom",
                end: "bottom top",
                scrub: true,
              },
            });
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
      aria-labelledby="big-cta-heading"
      className="relative overflow-hidden bg-background text-ink border-t border-divider py-24 md:py-36"
    >
      <div
        className="hidden md:block pointer-events-none absolute inset-0"
        aria-hidden="true"
      >
        <div
          data-parallax-speed="-50"
          className="absolute top-[14%] left-[4%] w-[180px] lg:w-[220px] aspect-[3/4] overflow-hidden border border-divider bg-ink"
        >
          <Image
            src={mediaAssets.storefront.src}
            alt={mediaAssets.storefront.alt}
            fill
            loading="lazy"
            sizes="220px"
            className="object-cover"
          />
        </div>

        <div
          data-parallax-speed="50"
          className="absolute bottom-[14%] right-[5%] w-[180px] lg:w-[220px] aspect-[4/3] overflow-hidden border border-divider bg-ink p-6"
        >
          <Image
            src={mediaAssets.logo.src}
            alt={mediaAssets.logo.alt}
            fill
            loading="lazy"
            sizes="220px"
            className="object-contain p-5"
          />
        </div>
      </div>

      <Container className="relative z-10 text-center flex flex-col items-center">
        <p className="big-cta-fade inline-flex items-center gap-3 text-[11px] font-medium tracking-[0.22em] uppercase text-muted mb-6">
          <span className="h-px w-6 bg-accent" aria-hidden="true" />
          {bigCtaContent.eyebrow}
          <span className="h-px w-6 bg-accent" aria-hidden="true" />
        </p>

        <RevealText
          as="h2"
          id="big-cta-heading"
          lines={[
            bigCtaContent.headlineLines[0],
            bigCtaContent.headlineLines[1],
          ]}
          className="font-display text-[clamp(3.6rem,10.5vw,9rem)] leading-[0.88] tracking-[0.01em] text-ink mb-7"
        />

        <p className="big-cta-fade text-[15px] md:text-[17px] leading-[1.8] text-muted max-w-[480px] mb-10">
          {bigCtaContent.subline}
        </p>

        <div className="big-cta-fade flex flex-wrap justify-center gap-4">
          <Button href={siteConfig.phoneHref} variant="primary" size="lg">
            Call to Book
          </Button>
          <Button
            href={siteConfig.whatsappHref}
            external
            variant="outline"
            size="lg"
          >
            WhatsApp
          </Button>
        </div>
      </Container>
    </section>
  );
}
