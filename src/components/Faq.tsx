"use client";

import { useEffect, useRef, useState } from "react";
import { mediaAssets } from "@/data/site";
import { useSiteContent } from "@/context/SiteContentContext";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { createMotionContext, EASE_EDITORIAL } from "@/lib/gsap";
import { Container } from "./Container";
import { Grid, ImageReveal, RevealText, SectionLabel } from "./ui";

export function Faq() {
  const root = useRef<HTMLElement>(null);
  const { faqs } = useSiteContent();
  const [openId, setOpenId] = useState<string | null>(faqs[0]?.id ?? null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) return;

    return createMotionContext(root, ({ gsap }) => {
      gsap.fromTo(
        ".faq-item-reveal",
        { y: 40, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.08,
          ease: EASE_EDITORIAL,
          clearProps: "transform",
          scrollTrigger: {
            trigger: ".faq-list",
            start: "top 80%",
            once: true,
          },
        }
      );
    });
  }, [reducedMotion]);

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section
      ref={root}
      id="faq"
      className="section-spacing bg-background text-ink border-t border-divider"
      aria-labelledby="faq-heading"
    >
      <Container>
        <Grid className="gap-y-12 items-start">
          <div className="col-span-4 md:col-span-5">
            <div className="mb-8 md:mb-10">
              <SectionLabel number="04" label="FAQ" withDivider />
            </div>
            <ImageReveal
              src={mediaAssets.storefront.src}
              alt={mediaAssets.storefront.alt}
              sizes="(max-width: 768px) 100vw, 42vw"
              aspectClassName="aspect-[3/4]"
              direction="bottom"
            />
          </div>

          <div className="col-span-4 md:col-span-6 md:col-start-7 md:pt-14">
            <RevealText
              as="h2"
              id="faq-heading"
              lines={["Common", "Questions."]}
              className="font-display text-[clamp(2.8rem,6.4vw,5.4rem)] leading-[0.92] text-ink mb-10 md:mb-12"
            />

            <div className="faq-list border-t border-divider">
              {faqs.map((item) => {
                const isOpen = openId === item.id;
                const buttonId = `faq-trigger-${item.id}`;
                const panelId = `faq-panel-${item.id}`;

                return (
                  <div
                    key={item.id}
                    className="faq-item-reveal border-b border-divider"
                  >
                    <h3>
                      <button
                        id={buttonId}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => toggleItem(item.id)}
                        className="group w-full py-6 md:py-7 flex items-center justify-between gap-6 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
                      >
                        <span
                          className={`font-display text-[1.35rem] md:text-[1.7rem] leading-[1.1] transition-colors duration-300 ${
                            isOpen
                              ? "text-accent"
                              : "text-ink group-hover:text-accent"
                          }`}
                        >
                          {item.question}
                        </span>

                        <span
                          aria-hidden="true"
                          className="relative inline-flex h-8 w-8 shrink-0 items-center justify-center border border-divider-strong text-ink transition-colors duration-300 group-hover:border-accent"
                        >
                          <span className="absolute h-[1.5px] w-3.5 bg-current" />
                          <span
                            className={`absolute h-[1.5px] w-3.5 bg-current transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                              isOpen
                                ? "rotate-0 opacity-0 scale-x-0"
                                : "rotate-90 opacity-100 scale-x-100"
                            }`}
                          />
                        </span>
                      </button>
                    </h3>

                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isOpen
                          ? "grid-rows-[1fr] opacity-100"
                          : "grid-rows-[0fr] opacity-0"
                      }`}
                    >
                      <div className="overflow-hidden">
                        <p className="pb-7 pr-8 text-[15px] leading-[1.85] text-muted max-w-[560px]">
                          {item.answer}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </Grid>
      </Container>
    </section>
  );
}
