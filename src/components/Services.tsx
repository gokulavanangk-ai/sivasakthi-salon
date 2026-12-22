"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { siteConfig } from "@/data/site";
import { useSiteContent } from "@/context/SiteContentContext";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { createMotionContext, EASE_EDITORIAL } from "@/lib/gsap";
import { Container } from "./Container";
import { Button, Grid, RevealText, SectionLabel } from "./ui";

export function Services() {
  const root = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();
  const { services } = useSiteContent();

  const visibleServices = services.filter((service) => service.visible);

  useEffect(() => {
    if (reducedMotion) return;

    return createMotionContext(root, ({ gsap }) => {
      gsap.fromTo(
        ".service-card",
        { y: 40, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.1,
          ease: EASE_EDITORIAL,
          clearProps: "transform",
          scrollTrigger: {
            trigger: ".services-grid",
            start: "top 80%",
            once: true,
          },
        },
      );
    });
  }, [reducedMotion]);

  return (
    <section
      ref={root}
      id="services"
      className="section-spacing bg-background text-ink border-t border-divider"
      aria-labelledby="services-heading"
    >
      <Container>
        <Grid className="items-end gap-y-6 mb-12 md:mb-16">
          <div className="col-span-4 md:col-span-8">
            <div className="mb-5">
              <SectionLabel number="02" label="Services" withDivider />
            </div>
            <RevealText
              as="h2"
              id="services-heading"
              lines={["Men’s Grooming", "Services."]}
              className="font-display text-[clamp(2.8rem,6.8vw,6rem)] leading-[0.92] text-ink"
            />
          </div>

          <div className="col-span-4 md:col-span-4 md:text-right flex flex-col md:items-end gap-4">
            <p className="text-[14px] leading-[1.8] text-muted max-w-[320px]">
              Haircuts, beard styling, hair care, and complete grooming packages
              tailored to your preferences.
            </p>
            <Button href={siteConfig.phoneHref} variant="primary">
              Call to Book
            </Button>
          </div>
        </Grid>

        <div className="services-grid layout-grid gap-y-12">
          {visibleServices.map((service, index) => (
            <article
              key={service.id}
              className="service-card group col-span-4 md:col-span-6 flex flex-col border-t border-divider-strong pt-6"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-ink mb-6">
                {service.image ? (
                  <Image
                    src={service.image}
                    alt={service.alt}
                    fill
                    loading="lazy"
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]"
                  />
                ) : null}
                <div
                  className="absolute inset-0 bg-ink/20 group-hover:bg-ink/30 transition-colors duration-500"
                  aria-hidden="true"
                />
                <span className="absolute top-4 left-4 bg-ink/85 backdrop-blur-sm text-background text-[11px] font-medium tracking-[0.2em] uppercase px-3 py-1.5 tabular-nums">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>

              <div className="flex items-start justify-between gap-4 mb-3">
                <h3 className="font-display text-[clamp(2rem,3.4vw,2.9rem)] leading-[0.96] text-ink">
                  {service.title}
                </h3>
                {service.price.trim() ? (
                  <span className="font-display text-[1.6rem] md:text-[2rem] leading-none text-accent shrink-0 tabular-nums">
                    {service.price}
                  </span>
                ) : null}
              </div>

              <p className="text-[14px] md:text-[15px] leading-[1.8] text-muted mb-6 max-w-[540px]">
                {service.description}
              </p>

              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 border-t border-divider pt-5 mb-6 text-[14px] text-ink">
                {service.items.map((item) => (
                  <li key={item} className="flex items-baseline gap-2.5">
                    <span
                      className="inline-block h-1.5 w-1.5 rounded-full bg-accent shrink-0 translate-y-[-1px]"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-auto pt-4 border-t border-divider flex items-center justify-between gap-4">
                <a
                  href={siteConfig.phoneHref}
                  className="text-[11px] font-semibold tracking-[0.2em] uppercase text-ink hover:text-accent transition-colors duration-300"
                >
                  Call to Book
                </a>
                <a
                  href={siteConfig.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-semibold tracking-[0.2em] uppercase text-muted hover:text-accent transition-colors duration-300"
                >
                  WhatsApp ↗
                </a>
              </div>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}
