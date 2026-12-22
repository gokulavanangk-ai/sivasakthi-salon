"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { mediaAssets, navItems, siteConfig } from "@/data/site";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { Button } from "./ui";

const SCROLL_THRESHOLD = 80;
const DIRECTION_DELTA = 6;

export function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);

  const reducedMotion = useReducedMotion();
  const lastScrollY = useRef(0);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const closeMenu = useCallback((restoreFocus = false) => {
    setOpen(false);
    if (restoreFocus) {
      requestAnimationFrame(() => toggleRef.current?.focus());
    }
  }, []);

  useEffect(() => {
    let ticking = false;
    lastScrollY.current = window.scrollY;

    const update = () => {
      const y = window.scrollY;
      setScrolled(y > SCROLL_THRESHOLD);

      if (y <= SCROLL_THRESHOLD) {
        setHidden(false);
      } else if (y - lastScrollY.current > DIRECTION_DELTA) {
        setHidden(true);
      } else if (lastScrollY.current - y > DIRECTION_DELTA) {
        setHidden(false);
      }

      if (Math.abs(y - lastScrollY.current) >= DIRECTION_DELTA || y <= SCROLL_THRESHOLD) {
        lastScrollY.current = y;
      }
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => { if (desktop.matches) closeMenu(false); };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [closeMenu]);

  useEffect(() => {
    if (!open) return;

    const menuEl = menuRef.current;
    const focusables = menuEl
      ? Array.from(
          menuEl.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        )
      : [];

    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    const focusTimer = requestAnimationFrame(() => {
      first?.focus();
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeMenu(true);
        return;
      }

      if (e.key === "Tab" && focusables.length > 0) {
        const active = document.activeElement;
        if (e.shiftKey && (active === first || active === toggleRef.current)) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, closeMenu]);

  const isHeaderHidden = hidden && !open;

  return (
    <>
      <header
        className={`fixed top-4 left-1/2 -translate-x-1/2 w-[calc(100%_-_2rem)] max-w-[960px] z-50 rounded-full border border-background/15 backdrop-blur-xl shadow-[0_10px_40px_#0004] transition-[transform,background-color] duration-500 ${
          isHeaderHidden ? "-translate-y-[calc(100%+2rem)]" : "translate-y-0"
        } ${scrolled || open ? "bg-ink/95" : "bg-ink/75"}`}
      >
        <div className="px-5 lg:px-7">
          <div className="flex items-center justify-between gap-5 h-16">
            <div className="shrink-0">
              <Link
                href="#top"
                className="inline-flex items-center gap-3 text-background"
                aria-label={`${siteConfig.brand} home`}
                onClick={() => closeMenu(false)}
              >
                <span className="lg:hidden font-display text-xl tracking-wide">{siteConfig.shortBrand}</span>
                <span className="hidden lg:block relative h-10 w-24 shrink-0">
                  <Image
                    src={mediaAssets.logo.src}
                    alt={mediaAssets.logo.alt}
                    fill
                    loading="lazy"
                    sizes="112px"
                    className="object-contain object-left"
                  />
                </span>
              </Link>
            </div>

            <nav
              className="hidden lg:flex items-center justify-center gap-5"
              aria-label="Primary navigation"
            >
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="text-[11px] font-medium tracking-[0.12em] uppercase text-background/80 hover:text-accent transition-colors duration-300"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="flex items-center justify-end gap-4">
              <div className="hidden lg:block">
                <Button
                  href={siteConfig.phoneHref}
                  variant="accent"
                  className="rounded-full min-w-0 px-5 py-3 text-[11px]"
                  aria-label={`Call to book at ${siteConfig.phoneDisplay}`}
                >
                  Call to Book
                </Button>
              </div>

              <button
                ref={toggleRef}
                type="button"
                className="lg:hidden inline-flex flex-col justify-center items-end gap-[6px] w-11 h-11 text-background cursor-pointer"
                aria-label={open ? "Close navigation menu" : "Open navigation menu"}
                aria-expanded={open}
                aria-controls="mobile-nav"
                onClick={() => setOpen((prev) => !prev)}
              >
                <span
                  className={`block h-px bg-current transition-transform duration-300 origin-center ${
                    open ? "w-6 translate-y-[7px] rotate-45" : "w-7"
                  }`}
                />
                <span
                  className={`block h-px bg-current transition-opacity duration-300 ${
                    open ? "opacity-0 w-6" : "opacity-100 w-5"
                  }`}
                />
                <span
                  className={`block h-px bg-current transition-transform duration-300 origin-center ${
                    open ? "w-6 -translate-y-[7px] -rotate-45" : "w-7"
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div
        id="mobile-nav"
        ref={menuRef}
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation"
        aria-hidden={!open}
        inert={!open}
        className={`lg:hidden fixed inset-0 z-40 h-[100dvh] overflow-y-auto w-full bg-ink text-background flex flex-col justify-between pt-28 pb-10 px-5 sm:px-8 transition-[opacity,clip-path] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open
            ? "opacity-100 [clip-path:inset(0_0_0%_0)] pointer-events-auto"
            : "opacity-0 [clip-path:inset(0_0_100%_0)] pointer-events-none"
        }`}
      >
        <button type="button" onClick={() => closeMenu(true)} className="self-end text-accent py-2" aria-label="Close navigation menu">Close</button>
        <nav className="flex flex-col gap-5" aria-label="Mobile navigation links">
          {navItems.map((item, i) => (
            <a
              key={item.href}
              href={item.href}
              tabIndex={open ? 0 : -1}
              onClick={() => closeMenu(false)}
              style={{
                transitionDelay:
                  !reducedMotion && open ? `${90 + i * 55}ms` : "0ms",
              }}
              className={`group flex items-baseline gap-4 border-b border-background/10 pb-4 font-display text-[clamp(2.4rem,10vw,3.4rem)] leading-none text-background hover:text-accent transition-[transform,opacity,color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                open ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
              }`}
            >
              <span className="text-[11px] font-body font-medium tracking-[0.2em] text-accent tabular-nums">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span>{item.label}</span>
            </a>
          ))}
        </nav>

        <div
          style={{
            transitionDelay: !reducedMotion && open ? "380ms" : "0ms",
          }}
          className={`space-y-4 transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            open ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
        >
          <div className="grid grid-cols-1 gap-3">
            <Button
              href={siteConfig.phoneHref}
              variant="accent"
              className="w-full"
              tabIndex={open ? 0 : -1}
              onClick={() => closeMenu(false)}
            >
              Call to Book
            </Button>
            <Button
              href={siteConfig.whatsappHref}
              external
              variant="outline"
              className="w-full text-background border-background/30 hover:bg-background hover:text-ink hover:border-background"
              tabIndex={open ? 0 : -1}
              onClick={() => closeMenu(false)}
            >
              WhatsApp
            </Button>
          </div>
          <div className="flex flex-col gap-1 text-[13px] text-background/65 pt-2">
            <p>{siteConfig.address}</p>
            <p>{siteConfig.phoneDisplay}</p>
          </div>
        </div>
      </div>
    </>
  );
}
