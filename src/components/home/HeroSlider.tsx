"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import type { HeroSlide } from "@/commerce/types";
import { ProductImage } from "@/components/shop/ProductImage";
import { cn } from "@/lib/utils";

const textContainer: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.15 } },
};
const textItem: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } },
};

/** Full-width hero: crossfading photos with a slow zoom, staggered text, swipe, dots and arrows. */
export function HeroSlider({ slides, autoplaySeconds = 6 }: { slides: HeroSlide[]; autoplaySeconds?: number }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);
  const reduce = useReducedMotion();
  const count = slides.length;
  const active = count ? index % count : 0;
  const seconds = Math.max(3, autoplaySeconds || 6);

  useEffect(() => {
    if (paused || count < 2) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % count), seconds * 1000);
    return () => clearInterval(timer);
  }, [paused, count, seconds]);

  if (!count) return null;
  const go = (delta: number) => setIndex((i) => (i + delta + count) % count);
  const slide = slides[active];

  return (
    <section
      className="relative h-[460px] overflow-hidden bg-black sm:h-[540px] lg:h-[78vh] lg:max-h-[820px] lg:min-h-[560px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => {
        touchX.current = e.touches[0].clientX;
        setPaused(true);
      }}
      onTouchEnd={(e) => {
        if (touchX.current !== null) {
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        }
        touchX.current = null;
        setPaused(false);
      }}
      aria-roledescription="carousel"
      aria-label="Highlights"
    >
      {/* Photos, stacked and crossfading behind the text. */}
      {slides.map((s, i) => (
        <div
          key={s.id}
          className={cn("absolute inset-0 transition-opacity duration-1000", i === active ? "opacity-100" : "opacity-0")}
          aria-hidden={i !== active}
        >
          <div
            key={i === active ? `on-${index}` : "off"}
            className="hm-kenburns absolute inset-0"
            style={i === active && !reduce ? { animation: `hm-kenburns ${seconds + 2}s ease-out forwards` } : undefined}
          >
            <ProductImage src={s.image} alt="" priority={i === 0} />
          </div>
        </div>
      ))}
      <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/55 to-black/10" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/20" />
      <div className="pointer-events-none absolute -left-32 top-1/3 h-72 w-72 rounded-full bg-accent/10 blur-3xl" />

      <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-end px-5 pb-16 sm:justify-center sm:pb-0 lg:px-8">
        <motion.div
          key={`text-${active}`}
          variants={reduce ? undefined : textContainer}
          initial={reduce ? false : "hidden"}
          animate="show"
          className="max-w-2xl"
        >
          {slide.eyebrow && (
            <motion.p variants={reduce ? undefined : textItem} className="text-[11px] font-semibold uppercase tracking-[0.3em] text-accent">
              {slide.eyebrow}
            </motion.p>
          )}
          <motion.h1
            variants={reduce ? undefined : textItem}
            className="mt-3 text-[2rem] font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-7xl"
          >
            {slide.title}
          </motion.h1>
          {slide.text && (
            <motion.p variants={reduce ? undefined : textItem} className="mt-3 max-w-md text-sm text-white/75 sm:mt-5 sm:text-lg">
              {slide.text}
            </motion.p>
          )}
          <motion.div variants={reduce ? undefined : textItem} className="mt-6 flex flex-wrap gap-3 sm:mt-8">
            {slide.primaryLabel && slide.primaryHref && (
              <Link
                href={slide.primaryHref}
                className="group inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-6 text-xs font-bold uppercase tracking-[0.18em] text-black transition hover:bg-white sm:min-h-12 sm:px-8"
              >
                {slide.primaryLabel}
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </Link>
            )}
            {slide.secondaryLabel && slide.secondaryHref && (
              <Link
                href={slide.secondaryHref}
                className="inline-flex min-h-11 items-center rounded-full border border-white/30 bg-black/30 px-6 text-xs font-bold uppercase tracking-[0.18em] text-white backdrop-blur transition hover:border-accent hover:text-accent sm:min-h-12 sm:px-8"
              >
                {slide.secondaryLabel}
              </Link>
            )}
          </motion.div>
        </motion.div>
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            className="absolute left-4 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/40 text-white backdrop-blur transition hover:border-accent hover:text-accent lg:flex"
            aria-label="Previous slide"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            className="absolute right-4 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/40 text-white backdrop-blur transition hover:border-accent hover:text-accent lg:flex"
            aria-label="Next slide"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
          <div className="absolute inset-x-0 bottom-5 flex justify-center gap-1">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setIndex(i)}
                className="flex h-10 w-10 items-center justify-center"
                aria-label={`Show slide ${i + 1}`}
                aria-current={i === active}
              >
                <span className={cn("h-1.5 rounded-full transition-all duration-500", i === active ? "w-8 bg-accent" : "w-3 bg-white/40")} />
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
