"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useSiteContent } from "@/context/SiteContentContext";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { createMotionContext, EASE_EDITORIAL } from "@/lib/gsap";
import { Container } from "./Container";
import { Grid, RevealText, SectionLabel } from "./ui";

export function Gallery() {
  const root = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();
  const { gallery } = useSiteContent();

  const visiblePhotos = gallery.filter((photo) => photo.visible);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const closeLightbox = useCallback(() => setActiveIndex(null), []);

  const showPrev = useCallback(() => {
    setActiveIndex((prev) => {
      if (prev === null || visiblePhotos.length === 0) return null;
      return (prev - 1 + visiblePhotos.length) % visiblePhotos.length;
    });
  }, [visiblePhotos.length]);

  const showNext = useCallback(() => {
    setActiveIndex((prev) => {
      if (prev === null || visiblePhotos.length === 0) return null;
      return (prev + 1) % visiblePhotos.length;
    });
  }, [visiblePhotos.length]);

  useEffect(() => {
    if (reducedMotion) return;

    return createMotionContext(root, ({ gsap }) => {
      gsap.fromTo(
        ".gallery-photo-card",
        { y: 40, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.1,
          ease: EASE_EDITORIAL,
          clearProps: "transform",
          scrollTrigger: {
            trigger: ".gallery-grid",
            start: "top 80%",
            once: true,
          },
        },
      );
    });
  }, [reducedMotion]);

  useEffect(() => {
    if (activeIndex === null) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.querySelector<HTMLButtonElement>("button")?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Tab") {
        const buttons =
          dialogRef.current?.querySelectorAll<HTMLButtonElement>("button");
        if (!buttons?.length) return;
        const first = buttons[0];
        const last = buttons[buttons.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") showPrev();
      if (e.key === "ArrowRight") showNext();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [activeIndex, closeLightbox, showPrev, showNext]);

  const activePhoto = activeIndex !== null ? visiblePhotos[activeIndex] : null;

  return (
    <section
      ref={root}
      id="gallery"
      className="section-spacing bg-ink text-background"
      aria-labelledby="gallery-heading"
    >
      <Container>
        <Grid className="items-end gap-y-6 mb-12 md:mb-16">
          <div className="col-span-4 md:col-span-8">
            <div className="mb-5">
              <SectionLabel
                number="03"
                label="Gallery"
                tone="light"
                withDivider
              />
            </div>
            <RevealText
              as="h2"
              id="gallery-heading"
              lines={["Inside Our Salon."]}
              className="font-display text-[clamp(2.8rem,6.8vw,6rem)] leading-[0.92] text-background"
            />
          </div>

          <div className="col-span-4 md:col-span-4 md:text-right">
            <p className="text-[14px] leading-[1.8] text-background/70 max-w-[300px] md:ml-auto">
              Original photography from Sivasakthi Hair and Beauty Salon. Select
              any image to view larger.
            </p>
          </div>
        </Grid>

        {visiblePhotos.length === 0 ? (
          <p className="border border-background/15 p-8 text-[15px] text-background/65">
            Gallery photos will appear here once added.
          </p>
        ) : (
          <div className="gallery-grid layout-grid gap-y-8">
            {visiblePhotos.map((photo, index) => (
              <figure
                key={photo.id}
                className={`gallery-photo-card col-span-4 ${
                  visiblePhotos.length === 1 ? "md:col-span-8" : "md:col-span-6"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  aria-label={`Open full image: ${photo.caption || photo.alt}`}
                  className="group relative block w-full aspect-[4/3] overflow-hidden bg-[#171614] border border-background/10 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-4"
                >
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    fill
                    loading="lazy"
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className={`${
                      photo.src.endsWith(".png")
                        ? "object-contain p-10 bg-ink"
                        : "object-cover"
                    } transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]`}
                  />
                  <span
                    className="absolute inset-0 bg-ink/0 group-hover:bg-ink/20 transition-colors duration-300"
                    aria-hidden="true"
                  />
                </button>
                {photo.caption ? (
                  <figcaption className="mt-4 pt-3 border-t border-background/15 text-[13px] text-background/75">
                    {photo.caption}
                  </figcaption>
                ) : null}
              </figure>
            ))}
          </div>
        )}
      </Container>

      {activePhoto ? (
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.caption || activePhoto.alt}
          className="fixed inset-0 z-[70] bg-ink/95 backdrop-blur-sm flex flex-col items-center justify-center p-5 md:p-10"
          onClick={closeLightbox}
        >
          <div
            className="relative w-full max-w-[1100px] flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4">
              <p className="text-[12px] tracking-[0.18em] uppercase text-background/70 tabular-nums">
                {String((activeIndex ?? 0) + 1).padStart(2, "0")} /{" "}
                {String(visiblePhotos.length).padStart(2, "0")}
              </p>

              <div className="flex items-center gap-2">
                {visiblePhotos.length > 1 ? (
                  <>
                    <button
                      type="button"
                      onClick={showPrev}
                      aria-label="Previous image"
                      className="h-10 w-10 border border-background/25 text-background hover:border-accent hover:text-accent transition-colors cursor-pointer"
                    >
                      ←
                    </button>
                    <button
                      type="button"
                      onClick={showNext}
                      aria-label="Next image"
                      className="h-10 w-10 border border-background/25 text-background hover:border-accent hover:text-accent transition-colors cursor-pointer"
                    >
                      →
                    </button>
                  </>
                ) : null}
                <button
                  type="button"
                  onClick={closeLightbox}
                  aria-label="Close lightbox"
                  className="h-10 px-4 border border-background/25 text-[11px] font-semibold tracking-[0.2em] uppercase text-background hover:border-accent hover:text-accent transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="relative w-full h-[68vh] md:h-[74vh] bg-[#141312] border border-background/10 overflow-hidden">
              <Image
                src={activePhoto.src}
                alt={activePhoto.alt}
                fill
                loading="lazy"
                sizes="100vw"
                className="object-contain"
              />
            </div>

            {activePhoto.caption ? (
              <p className="text-[14px] text-background/80 text-center">
                {activePhoto.caption}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}
