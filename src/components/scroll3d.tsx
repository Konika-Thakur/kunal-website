"use client";

// Scroll-driven 3D effects in the style of large product pages:
// words that light up as you scroll, a film that tilts up and zooms to full screen,
// cards that stack in depth, a pinned horizontal reel row and pointer-tilt cards.

import Image from "next/image";
import {
  motion, useMotionTemplate, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue,
} from "framer-motion";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Film } from "@/data/site";
import { BgVideo } from "./motion";
import { PlayIcon } from "./media";

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Stretch a partial scroll range to cover 0–1, holding the end values.
 * Browser-accelerated scroll animations don't hold values outside their
 * keyframes, so a fade that ends at 0.22 would otherwise snap back.
 */
export function full<T>(range: number[], values: T[]): [number[], T[]] {
  const r = [...range];
  const v = [...values];
  if (r[0] > 0) { r.unshift(0); v.unshift(v[0]); }
  if (r[r.length - 1] < 1) { r.push(1); v.push(v[v.length - 1]); }
  return [r, v];
}

/* ------------------------------------------------------------------ */
/* Words that brighten one by one as the paragraph scrolls through.    */
/* ------------------------------------------------------------------ */

function Word({ p, range, gold, children }: { p: MotionValue<number>; range: [number, number]; gold: boolean; children: string }) {
  const opacity = useTransform(p, ...full(range, [0.14, 1]));
  return (
    <>
      <motion.span style={{ opacity }} className={gold ? "italic text-gold-2" : undefined}>
        {children}
      </motion.span>{" "}
    </>
  );
}

export function ScrollWords({ text, gold = [], className = "" }: { text: string; gold?: string[]; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.4"] });
  const words = text.split(" ");
  const goldSet = new Set(gold.map((g) => g.toLowerCase()));
  if (reduced) return <p className={className}>{text}</p>;
  return (
    <p ref={ref} className={className}>
      {words.map((w, i) => (
        <Word
          key={i}
          p={scrollYProgress}
          range={[i / words.length, Math.min(1, (i + 1.5) / words.length)]}
          gold={goldSet.has(w.replace(/[^\w’'-]/g, "").toLowerCase())}
        >
          {w}
        </Word>
      ))}
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* A film frame that rises from a tilted card to full screen.          */
/* ------------------------------------------------------------------ */

export function ZoomFilm3D({
  src, srcMobile, poster, eyebrow, title, sub,
}: { src: string; srcMobile?: string; poster: string; eyebrow: string; title: string; sub: string }) {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const rotateX = useTransform(p, [0, 0.45], reduced ? [0, 0] : [38, 0]);
  const scale = useTransform(p, [0, 0.55], reduced ? [1, 1] : [0.56, 1]);
  const radius = useTransform(p, [0, 0.55], reduced ? [0, 0] : [44, 0]);
  const y = useTransform(p, [0, 0.45], reduced ? ["0%", "0%"] : ["14%", "0%"]);
  const leadOpacity = useTransform(p, ...full([0, 0.22], [1, 0]));
  const leadY = useTransform(p, ...full([0, 0.22], [0, -60]));
  const textOpacity = useTransform(p, ...full([0.58, 0.75], [0, 1]));
  const textY = useTransform(p, ...full([0.58, 0.75], [40, 0]));
  const shade = useTransform(p, ...full([0.5, 0.75], [0, 0.55]));

  return (
    <section ref={ref} className="relative h-[230vh] bg-ink text-bone">
      <div className="sticky top-0 flex h-[100svh] items-center justify-center overflow-hidden [perspective:1400px]">
        <motion.p
          style={{ opacity: leadOpacity, y: leadY }}
          className="pointer-events-none absolute inset-x-0 top-[11vh] z-10 text-center font-display text-[clamp(40px,7vw,110px)] uppercase leading-none tracking-[0.03em]"
        >
          Shot from the <span className="text-gold-2">air</span>
        </motion.p>

        <motion.div
          style={{ rotateX, scale, y, borderRadius: radius, transformOrigin: "50% 100%" }}
          className="relative h-full w-full overflow-hidden bg-ink-2 shadow-[0_60px_120px_-30px_rgba(0,0,0,0.9)] will-change-transform"
        >
          <BgVideo src={src} srcMobile={srcMobile} poster={poster} />
          <motion.div style={{ opacity: shade }} className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
          <motion.div style={{ opacity: textOpacity, y: textY }} className="wrap absolute inset-x-0 bottom-0 pb-14 sm:pb-20">
            <p className="eyebrow text-gold-2">{eyebrow}</p>
            <h2 className="mt-3 max-w-4xl font-display text-[clamp(44px,7vw,112px)] uppercase leading-[0.92]">{title}</h2>
            <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-white/80">{sub}</p>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Full-screen panels that pin and sink back as the next one slides.   */
/* ------------------------------------------------------------------ */

export function StackPanel({
  index, count, progress, children,
}: { index: number; count: number; progress: MotionValue<number>; children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const last = index === count - 1;
  const span = 1 / Math.max(1, count - 1);
  // the last panel never sinks; keep every range inside 0–1 (browser-accelerated scroll animations reject others)
  const range: [number, number] = last ? [0, 1] : [Math.min(1, index * span), Math.min(1, (index + 1) * span)];
  const scale = useTransform(progress, range, reduced || last ? [1, 1] : [1, 0.86]);
  const rotateX = useTransform(progress, range, reduced || last ? [0, 0] : [0, 10]);
  const dim = useTransform(progress, ...full(range, reduced || last ? [0, 0] : [0, 0.65]));
  const radius = useTransform(progress, range, reduced || last ? [0, 0] : [0, 36]);
  return (
    <div className="sticky top-0 h-[100svh] overflow-hidden [perspective:1600px]">
      <motion.div style={{ scale, rotateX, borderRadius: radius, transformOrigin: "50% 0%" }} className="relative h-full w-full overflow-hidden will-change-transform">
        {children}
        <motion.div style={{ opacity: dim }} className="pointer-events-none absolute inset-0 bg-black" />
      </motion.div>
    </div>
  );
}

export function useStack() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  return { ref, progress: scrollYProgress };
}

/* ------------------------------------------------------------------ */
/* Pinned row of vertical reels that slides sideways, coverflow-style. */
/* ------------------------------------------------------------------ */

function ReelCard({ film, x, center, onPlay }: { film: Film; x: MotionValue<number>; center: number; onPlay: () => void }) {
  const reduced = useReducedMotion();
  const c = useMotionValue(center);
  const vw = useMotionValue(1440);
  useEffect(() => { c.set(center); }, [c, center]);
  useEffect(() => {
    const f = () => vw.set(window.innerWidth);
    f();
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, [vw]);
  // distance of the card's centre from the screen centre, in screen widths
  const d = useTransform([x, c, vw] as MotionValue<number>[], ([v, cc, w]: number[]) => (cc + v - w / 2) / w);
  const rotateY = useTransform(d, [-1, 0, 1], reduced ? [0, 0, 0] : [42, 0, -42]);
  const scale = useTransform(d, [-1, 0, 1], reduced ? [1, 1, 1] : [0.82, 1, 0.82]);
  const opacity = useTransform(d, [-1.1, 0, 1.1], [0.35, 1, 0.35]);
  return (
    <motion.button
      onClick={onPlay}
      style={{ rotateY, scale, opacity }}
      className="group relative aspect-[9/16] w-[62vw] shrink-0 overflow-hidden rounded-[28px] bg-ink-3 text-left shadow-[0_40px_80px_-30px_rgba(0,0,0,0.9)] sm:w-[34vw] lg:w-[22vw]"
    >
      <Image src={film.cover.src} alt={film.title} fill sizes="(min-width:1024px) 22vw, 62vw" className="object-cover transition duration-[1.2s] group-hover:scale-105" />
      <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
      <PlayIcon className="absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 text-white" />
      <span className="absolute bottom-5 left-5 right-5">
        <span className="block font-display text-2xl uppercase leading-tight text-white sm:text-3xl">{film.title}</span>
        <span className="text-sm text-white/70">{film.sub}</span>
      </span>
    </motion.button>
  );
}

export function ReelRow({ films, onPlay, eyebrow, title }: { films: Film[]; onPlay: (f: Film) => void; eyebrow: string; title: string }) {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [dist, setDist] = useState(0);
  const [centers, setCenters] = useState<number[]>([]);
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  const raw = useTransform(scrollYProgress, [0, 1], [0, -dist]);
  const x = useSpring(raw, { stiffness: 140, damping: 30, mass: 0.4 });

  useIsoLayout(() => {
    const measure = () => {
      const t = track.current;
      if (!t) return;
      setDist(Math.max(0, t.scrollWidth - window.innerWidth));
      setCenters(Array.from(t.children).map((c) => {
        const el = c as HTMLElement;
        return el.offsetLeft + el.offsetWidth / 2;
      }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (track.current) ro.observe(track.current);
    window.addEventListener("resize", measure);
    return () => { ro.disconnect(); window.removeEventListener("resize", measure); };
  }, [films.length]);

  return (
    <section ref={section} className="relative bg-ink text-bone" style={{ height: `calc(100svh + ${dist}px)` }}>
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden">
        <div className="wrap mb-8 flex flex-wrap items-end justify-between gap-4 sm:mb-12">
          <div>
            <p className="eyebrow text-gold">{eyebrow}</p>
            <h2 className="mt-3 font-display text-[clamp(44px,7vw,110px)] uppercase leading-[0.9]">{title}</h2>
          </div>
          <p className="max-w-xs text-sm text-bone-dim">Keep scrolling to move through the reels. Tap any one to play it.</p>
        </div>
        <motion.div ref={track} style={{ x }} className="flex gap-6 px-[19vw] [perspective:1200px] sm:px-[33vw] lg:px-[39vw]">
          {films.map((f, i) => (
            <ReelCard key={f.id} film={f} x={x} center={centers[i] ?? 0} onPlay={() => onPlay(f)} />
          ))}
        </motion.div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Card that tilts towards the pointer, with a soft light sweep.       */
/* ------------------------------------------------------------------ */

export function Tilt({ children, className = "", max = 9 }: { children: React.ReactNode; className?: string; max?: number }) {
  const reduced = useReducedMotion();
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const rx = useSpring(useTransform(py, [0, 1], [max, -max]), { stiffness: 180, damping: 18 });
  const ry = useSpring(useTransform(px, [0, 1], [-max, max]), { stiffness: 180, damping: 18 });
  const gx = useTransform(px, (v) => `${v * 100}%`);
  const gy = useTransform(py, (v) => `${v * 100}%`);
  const glare = useMotionTemplate`radial-gradient(circle at ${gx} ${gy}, rgba(255,255,255,0.22), transparent 55%)`;
  const [hover, setHover] = useState(false);

  if (reduced) return <div className={className}>{children}</div>;
  return (
    <div className={`[perspective:1000px] ${className}`}>
      <motion.div
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          const r = e.currentTarget.getBoundingClientRect();
          px.set((e.clientX - r.left) / r.width);
          py.set((e.clientY - r.top) / r.height);
        }}
        onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
        onPointerLeave={() => { setHover(false); px.set(0.5); py.set(0.5); }}
        style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}
        className="relative"
      >
        {children}
        <motion.span
          aria-hidden
          style={{ background: glare, opacity: hover ? 1 : 0 }}
          className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
        />
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Block that flips up from the page plane when it scrolls into view.  */
/* ------------------------------------------------------------------ */

export function Flip3D({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;
  return (
    <div className={`[perspective:900px] ${className}`}>
      <motion.div
        initial={{ rotateX: -75, opacity: 0, y: 30 }}
        whileInView={{ rotateX: 0, opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 1.1, delay, ease: [0.16, 1, 0.3, 1] }}
        style={{ transformOrigin: "50% 100%" }}
      >
        {children}
      </motion.div>
    </div>
  );
}
