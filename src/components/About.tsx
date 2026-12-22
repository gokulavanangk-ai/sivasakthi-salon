"use client";

import { useEffect, useRef } from "react";
import { useSiteContent } from "@/context/SiteContentContext";
import { aboutContent, siteConfig } from "@/data/site";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { createMotionContext, EASE_EDITORIAL } from "@/lib/gsap";
import { Container } from "./Container";
import { Button, Grid, ImageReveal, RevealText, SectionLabel } from "./ui";

export function About() {
  const { about } = useSiteContent();
  const root = useRef<HTMLElement>(null);
  const statRef = useRef<HTMLSpanElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) {
      if (statRef.current) {
        statRef.current.textContent = `${aboutContent.statValue}${aboutContent.statSuffix}`;
      }
      return;
    }

    return createMotionContext(root, ({ gsap }) => {
      gsap.fromTo(
        ".about-fade",
        { y: 40, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.1,
          ease: EASE_EDITORIAL,
          clearProps: "transform",
          scrollTrigger: {
            trigger: ".about-copy",
            start: "top 80%",
            once: true,
          },
        }
      );

      if (statRef.current) {
        const el = statRef.current;
        const counter = { value: 0 };
        el.textContent = `0${aboutContent.statSuffix}`;

        gsap.to(counter, {
          value: aboutContent.statValue,
          duration: 1.5,
          ease: EASE_EDITORIAL,
          snap: { value: 1 },
          scrollTrigger: {
            trigger: ".about-stat",
            start: "top 85%",
            once: true,
          },
          onUpdate: () => {
            el.textContent = `${Math.round(counter.value)}${aboutContent.statSuffix}`;
          },
          onComplete: () => {
            el.textContent = `${aboutContent.statValue}${aboutContent.statSuffix}`;
          },
        });
      }
    });
  }, [reducedMotion]);

  return (
    <section
      ref={root}
      id="about"
      className="section-spacing bg-background text-ink"
      aria-labelledby="about-heading"
    >
      <Container>
        <Grid className="gap-y-12 items-start">
          <div className="col-span-4 md:col-span-5">
            <div className="mb-8 md:mb-10">
              <SectionLabel number="01" label={aboutContent.label} withDivider />
            </div>

            <ImageReveal
              src={about.imageUrl || aboutContent.image.src}
              alt={about.imageUrl ? about.altText : aboutContent.image.alt}
              sizes="(max-width: 768px) 100vw, 42vw"
              aspectClassName="aspect-[4/5]"
              direction="bottom"
            />
          </div>

          <div className="about-copy col-span-4 md:col-span-6 md:col-start-7 md:pt-14 flex flex-col justify-between">
            <div>
              <RevealText
                as="h2"
                id="about-heading"
                lines={[aboutContent.headingLines[0], aboutContent.headingLines[1]]}
                className="font-display text-[clamp(2.8rem,6.5vw,5.6rem)] leading-[0.92] text-ink mb-8 md:mb-10"
              />

              <p className="about-fade text-[16px] md:text-[18px] leading-[1.85] text-muted max-w-[580px] mb-10">
                {aboutContent.copy}
              </p>

              <div className="about-fade flex flex-wrap gap-4">
                <Button href={siteConfig.phoneHref} variant="primary">
                  Call to Book
                </Button>
                <Button href={siteConfig.whatsappHref} external variant="outline">
                  WhatsApp
                </Button>
              </div>
            </div>

            <div className="about-stat mt-12 md:mt-16 pt-8 border-t border-divider-strong">
              <div className="about-fade flex items-end gap-6">
                <p className="font-display text-[clamp(4rem,7vw,6.2rem)] leading-none text-ink tabular-nums">
                  <span ref={statRef}>
                    {aboutContent.statValue}
                    {aboutContent.statSuffix}
                  </span>
                </p>
                <p className="text-[12px] font-semibold tracking-[0.2em] uppercase text-muted leading-[1.6] max-w-[200px] pb-2">
                  {aboutContent.statLabel}
                </p>
              </div>
            </div>
          </div>
        </Grid>
      </Container>
    </section>
  );
}
