"use client";

import { useEffect, useRef } from "react";
import { siteConfig } from "@/data/site";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { createMotionContext, EASE_EDITORIAL } from "@/lib/gsap";
import { Container } from "./Container";
import { Button, Grid, RevealText, SectionLabel } from "./ui";

export function Contact() {
  const root = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) return;

    return createMotionContext(root, ({ gsap }) => {
      gsap.fromTo(
        ".contact-reveal",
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
    });
  }, [reducedMotion]);

  return (
    <section
      ref={root}
      id="contact"
      className="section-spacing bg-ink text-background border-t border-background/10"
      aria-labelledby="contact-heading"
    >
      <Container>
        <div className="mb-12 md:mb-16">
          <div className="mb-5">
            <SectionLabel
              number="05"
              label="Contact & Hours"
              tone="light"
              withDivider
            />
          </div>
          <RevealText
            as="h2"
            id="contact-heading"
            lines={["Visit Or", "Call Us."]}
            className="font-display text-[clamp(2.8rem,6.8vw,6rem)] leading-[0.92] text-background"
          />
        </div>

        <Grid className="gap-y-12">
          <div className="contact-reveal col-span-4 md:col-span-6 space-y-8">
            <p className="text-[15px] md:text-[17px] leading-[1.85] text-background/75 max-w-[520px]">
              Call or message us directly on WhatsApp to plan your haircut, beard styling, or grooming session at our Pandian Nagar salon.
            </p>

            <div className="flex flex-wrap gap-4">
              <Button href={siteConfig.phoneHref} variant="accent" size="lg">
                Call to Book
              </Button>
              <Button
                href={siteConfig.whatsappHref}
                external
                variant="outline"
                size="lg"
                className="text-background border-background/35 hover:bg-background hover:text-ink hover:border-background"
              >
                WhatsApp
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-6 border-t border-background/15">
              <div>
                <p className="text-[10px] font-medium tracking-[0.22em] uppercase text-background/60 mb-2">
                  Address
                </p>
                <p className="text-[14px] text-background/90 leading-[1.75] mb-3">
                  {siteConfig.address}
                </p>
                <a
                  href={siteConfig.mapsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.2em] uppercase text-accent hover:text-background transition-colors duration-300"
                >
                  Directions <span aria-hidden="true">↗</span>
                </a>
              </div>

              <div className="space-y-5">
                <div>
                  <p className="text-[10px] font-medium tracking-[0.22em] uppercase text-background/60 mb-2">
                    Phone &amp; WhatsApp
                  </p>
                  <a
                    href={siteConfig.phoneHref}
                    className="text-[14px] text-background/90 hover:text-accent transition-colors duration-300"
                  >
                    {siteConfig.phoneDisplay}
                  </a>
                </div>
                <div>
                  <p className="text-[10px] font-medium tracking-[0.22em] uppercase text-background/60 mb-2">
                    Email
                  </p>
                  <a
                    href={`mailto:${siteConfig.email}`}
                    className="text-[14px] text-background/90 hover:text-accent transition-colors duration-300 break-words"
                  >
                    {siteConfig.email}
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div className="contact-reveal col-span-4 md:col-span-5 md:col-start-8 border border-background/15 p-7 md:p-10 bg-background/[0.02]">
            <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-accent mb-6">
              Opening Hours
            </p>
            <ul className="divide-y divide-background/10">
              {siteConfig.hours.map((entry) => (
                <li
                  key={entry.day}
                  className="py-3.5 flex items-center justify-between gap-4 text-[14px]"
                >
                  <span className="text-background/75">{entry.day}</span>
                  <span
                    className={
                      entry.closed
                        ? "font-semibold uppercase tracking-[0.14em] text-accent"
                        : "text-background"
                    }
                  >
                    {entry.hours}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Grid>
      </Container>
    </section>
  );
}
