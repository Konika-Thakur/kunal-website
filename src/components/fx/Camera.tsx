"use client";

// A real Sony α7 IV with FE 24–105 mm G lens, from two photos cut out of their white backgrounds.
// Photos: Bautsch, Wikimedia Commons, CC0 (public domain dedication):
//   File:Sony.alpha.7IV.G.24-105mm.DSC00147.png (rear) · File:Sony.alpha.7IV.G-Master.24-105mm.DSC00141.jpg (front)
//
// The section pins and plays as a sequence of product shots, driven by scroll:
//   1 · the rear view fades up from black
//   2 · it glides out as the front view glides in, and a band of light sweeps across the body
//   3 · two slow close-ups (controls, then the lens), each with a short caption beside it
//   4 · the view flies through the lens glass into the full-screen showreel
// The lens glass came out transparent in the cut-out, so the film is seen through the real glass.

import Image from "next/image";
import {
  animate, motion, useInView, useMotionTemplate, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform,
  type MotionValue,
} from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { full } from "../scroll3d";

const FRONT = { src: "/media/camera/sony-a7iv-front.webp", w: 3000, h: 2172 };
const REAR = { src: "/media/camera/sony-a7iv-rear.webp", w: 2400, h: 1693 };
const ASPECT = FRONT.w / FRONT.h;
// lens opening in the front photo, fitted to the inner edge of the filter ring.
// cx, cy: centre as fractions of width / height · rx, ry: radii as fractions of the WIDTH · rot: tilt in degrees
const LENS = { cx: 1755 / 2000, cy: 1036 / 1449, rx: 113 / 2000, ry: 320 / 2000, rot: 18.3 };
// the cluster of dials and buttons on the top plate (fractions of width / height)
const CONTROLS = { x: 0.22, y: 0.44 };

const FILM = { src: "/media/video/showreel.mp4", poster: "/media/video/showreel-poster.webp" };
const SIZES_FRONT = "(min-width: 1024px) 120vw, 100vw"; // large enough to stay sharp in the close-ups
const SIZES_REAR = "(min-width: 1200px) 1040px, 94vw";
const ALT = "Sony α7 IV mirrorless camera with a 24–105 mm lens";

function useSize(ref: React.RefObject<HTMLElement | null>) {
  const [s, setS] = useState({ w: 1280, h: 800 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setS({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return s;
}

/** Muted looping film: the file is requested only when it nears the screen, and it plays only while on screen. */
function Film({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const load = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); load.disconnect(); } }, { rootMargin: "100% 0px" });
    const play = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()));
    load.observe(v);
    play.observe(v);
    return () => { load.disconnect(); play.disconnect(); };
  }, []);
  return (
    <video ref={ref} className={`h-full w-full object-cover ${className}`} src={near ? FILM.src : undefined} poster={FILM.poster} autoPlay muted loop playsInline preload="metadata" aria-hidden />
  );
}

/** What sits behind the lens glass in the photo: a still frame (or the live film when `live`). */
function LensFilm({ live = false }: { live?: boolean }) {
  return (
    <div
      aria-hidden
      className="absolute overflow-hidden rounded-[50%] bg-black"
      style={{
        left: `${(LENS.cx - LENS.rx) * 100}%`,
        top: `calc(${LENS.cy * 100}% - ${LENS.ry * ASPECT * 100}%)`,
        width: `${LENS.rx * 2 * 100}%`,
        height: `${LENS.ry * 2 * ASPECT * 100}%`,
        transform: `rotate(${LENS.rot}deg)`,
      }}
    >
      {/* counter-rotated and oversized so the picture stays level and fills the tilted ellipse */}
      <div className="absolute left-1/2 top-1/2 h-[120%] w-[340%]" style={{ transform: `translate(-50%,-50%) rotate(${-LENS.rot}deg)` }}>
        {live ? <Film /> : <Image src={FILM.poster} alt="" fill sizes="320px" className="object-cover" />}
      </div>
      <span className="absolute inset-0 bg-[radial-gradient(circle_at_40%_35%,rgba(255,244,225,.18),transparent_60%)]" />
    </div>
  );
}

/** One-time reveal when the section first comes into view: the camera rises out of black and settles. */
function useIntro(stage: React.RefObject<HTMLElement | null>) {
  const seen = useInView(stage, { once: true, amount: 0.35 });
  const k = useMotionValue(0);
  useEffect(() => {
    if (!seen) return;
    const run = animate(k, 1, { duration: 1.9, ease: [0.16, 1, 0.3, 1] });
    return () => run.stop();
  }, [seen, k]);
  const filter = useTransform(k, (v) => (v >= 0.999 ? "none" : `brightness(${v.toFixed(3)})`));
  const scale = useTransform(k, [0, 1], [1.1, 1]);
  return { seen, filter, scale };
}

export default function Camera() {
  const reduced = !!useReducedMotion();
  return reduced ? <Still /> : <Pinned />;
}

type Key = { p: number; k: number; x: number; y: number };

function Pinned() {
  const ref = useRef<HTMLElement>(null);
  const sticky = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const { w: vw, h: vh } = useSize(sticky);
  const intro = useIntro(stage);

  // --- layout: the camera's box on screen, and where its lens glass sits inside it -------------
  const wide = vw >= 1024;
  const cw = Math.min(vw * (vw < 700 ? 0.94 : wide ? 0.6 : 0.74), vh * 0.62 * ASPECT, 1040);
  const ch = cw / ASPECT;
  const left = (vw - cw) / 2;
  const top = (vh - ch) / 2 + vh * 0.035;
  const lx0 = left + LENS.cx * cw;
  const ly0 = top + LENS.cy * ch;
  const ew0 = LENS.rx * 2 * cw;
  const eh0 = LENS.ry * 2 * cw;
  // zoom at which the tilted lens ellipse, centred, fully covers the screen (checked at the four corners)
  const coverZoom = (() => {
    const r = (LENS.rot * Math.PI) / 180;
    const ea = ew0 / 2, eb = eh0 / 2;
    let m = 1;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const X = (sx * vw) / 2, Y = (sy * vh) / 2;
      const u = X * Math.cos(r) + Y * Math.sin(r);
      const v = -X * Math.sin(r) + Y * Math.cos(r);
      m = Math.max(m, (u / ea) ** 2 + (v / eb) ** 2);
    }
    return Math.sqrt(m) * 1.03;
  })();

  // --- the camera move: zoom and where the lens centre is on screen, as keyframes over scroll ----
  // close-ups put their subject at `focus`, leaving room for a caption beside it on wide screens
  const focus = { x: wide ? vw * 0.6 : vw * 0.5, y: wide ? vh * 0.52 : vh * 0.42 };
  const K1 = 1.9;
  const K2 = wide ? 1.5 : 1.7;
  const controlsShot = { x: focus.x + K1 * (LENS.cx - CONTROLS.x) * cw, y: focus.y + K1 * (LENS.cy - CONTROLS.y) * ch };
  const keys: Key[] = [
    { p: 0.4, k: 1, x: lx0, y: ly0 },
    { p: 0.48, k: K1, ...controlsShot },
    { p: 0.55, k: K1, ...controlsShot },
    { p: 0.63, k: K2, x: focus.x, y: focus.y },
    { p: 0.68, k: K2, x: focus.x, y: focus.y },
    { p: 0.92, k: coverZoom, x: vw / 2, y: vh / 2 },
  ];
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const state = (v: number) => {
    if (v <= keys[0].p) return keys[0];
    for (let i = 1; i < keys.length; i++) {
      const a = keys[i - 1], b = keys[i];
      if (v <= b.p) {
        const t = smooth((v - a.p) / (b.p - a.p));
        // zoom eases in log space, so it feels like a steady push rather than a lurch
        return { p: v, k: Math.exp(Math.log(a.k) + (Math.log(b.k) - Math.log(a.k)) * t), x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      }
    }
    return keys[keys.length - 1];
  };

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 }) as MotionValue<number>;

  const scale = useTransform(p, (v) => state(v).k);
  const x = useTransform(p, (v) => state(v).x - lx0);
  const y = useTransform(p, (v) => state(v).y - ly0);
  // the lens ring blurs as it rushes past the edges of the screen
  const camBlurPx = useTransform(p, ...full([0.74, 0.9], [0, 14]));
  const camBlur = useTransform(camBlurPx, (v) => (v > 0.05 ? `blur(${v.toFixed(2)}px)` : "none"));

  // --- shots 1 and 2: the rear view glides out as the front view glides in -----------------------
  const rearX = useTransform(p, ...full([0.15, 0.3], [0, -vw * 0.5]));
  const rearOp = useTransform(p, ...full([0.17, 0.28], [1, 0]));
  const rearRot = useTransform(p, ...full([0, 0.28], [-7, 12]));
  const rearScale = useTransform(p, ...full([0, 0.28], [1, 1.07]));
  const frontX = useTransform(p, ...full([0.17, 0.33], [vw * 0.5, 0]));
  const frontOp = useTransform(p, ...full([0.19, 0.3], [0, 1]));
  const frontRot = useTransform(p, ...full([0.17, 0.34], [-16, 0]));
  // a band of light crosses the body as the front view settles
  const sweepPos = useTransform(p, ...full([0.27, 0.41], [84, 16]));
  const sweepMaskPos = useMotionTemplate`${sweepPos}% 0%`;
  const floor = useTransform(p, ...full([0.2, 0.34, 0.66, 0.76], [0.35, 1, 1, 0]));

  // --- a slight tilt towards the pointer while the whole camera is in view -----------------------
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 110, damping: 20 });
  const sy = useSpring(my, { stiffness: 110, damping: 20 });
  const tiltK = useTransform(p, ...full([0.3, 0.36], [1, 0]));
  const tiltY = useTransform([sx, tiltK] as MotionValue<number>[], ([a, b]: number[]) => a * 6 * b);
  const tiltX = useTransform([sy, tiltK] as MotionValue<number>[], ([a, b]: number[]) => -a * 4 * b);

  // --- the film: one full-screen video, shown through a mask that is exactly the lens glass ------
  const portalClip = useTransform(p, (v) => {
    const s = state(v);
    const ea = (ew0 / 2) * s.k, eb = (eh0 / 2) * s.k;
    const r = (LENS.rot * Math.PI) / 180;
    const f = (n: number) => n.toFixed(1);
    const x1 = s.x + ea * Math.cos(r), y1 = s.y + ea * Math.sin(r);
    const x2 = s.x - ea * Math.cos(r), y2 = s.y - ea * Math.sin(r);
    return `path("M ${f(x1)} ${f(y1)} A ${f(ea)} ${f(eb)} ${LENS.rot} 0 1 ${f(x2)} ${f(y2)} A ${f(ea)} ${f(eb)} ${LENS.rot} 0 1 ${f(x1)} ${f(y1)} Z")`;
  });
  // takes over from the still frame in the photo once the front view has settled and the tilt is off
  const portalOp = useTransform(p, ...full([0.36, 0.4], [0, 1]));
  const shade = useTransform(p, ...full([0.88, 0.95], [0, 0.55]));

  // --- words -------------------------------------------------------------------------------------
  const headOp = useTransform(p, ...full([0, 0.1, 0.18], [1, 1, 0]));
  const headY = useTransform(p, ...full([0, 0.18], [0, -40]));
  const hint = useTransform(p, ...full([0, 0.05], [1, 0]));
  const c1Op = useTransform(p, ...full([0.45, 0.49, 0.54, 0.57], [0, 1, 1, 0]));
  const c1Y = useTransform(p, ...full([0.45, 0.49], [24, 0]));
  const c2Op = useTransform(p, ...full([0.61, 0.65, 0.68, 0.72], [0, 1, 1, 0]));
  const c2Y = useTransform(p, ...full([0.61, 0.65], [24, 0]));
  const endOp = useTransform(p, ...full([0.9, 0.97], [0, 1]));
  const endY = useTransform(p, ...full([0.9, 0.97], [40, 0]));

  // captions sit beside their subject on wide screens, and along the bottom on small ones
  const sideCol = Math.max(220, Math.min(360, vw * 0.24));
  const caption = "pointer-events-none absolute";
  const captionSmall = "wrap pointer-events-none absolute inset-x-0 bottom-8 sm:bottom-12";

  return (
    <section ref={ref} className="relative bg-ink text-bone" style={{ height: "460vh" }} aria-label="The camera behind the films">
      <div
        ref={sticky}
        className="sticky top-0 h-[100svh] overflow-hidden"
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          mx.set((e.clientX / vw) * 2 - 1);
          my.set((e.clientY / vh) * 2 - 1);
        }}
        onPointerLeave={() => { mx.set(0); my.set(0); }}
      >
        {/* a soft pool of studio light under the camera */}
        <motion.div
          aria-hidden
          style={{ opacity: floor, left: vw / 2 - cw * 0.6, top: top + ch * 0.55, width: cw * 1.2, height: ch * 0.7 }}
          className="pointer-events-none absolute rounded-[50%] bg-[radial-gradient(closest-side,rgba(255,244,225,.10),transparent)] blur-2xl"
        />

        <motion.div style={{ opacity: headOp, y: headY }} className="pointer-events-none absolute inset-x-0 top-[12vh] px-5 text-center">
          <p className="eyebrow text-gold-2">The camera</p>
          <p className="mt-3 font-display text-[clamp(30px,4.4vw,68px)] uppercase leading-none tracking-[0.03em]">Behind every frame</p>
        </motion.div>

        <div ref={stage} className="absolute" style={{ left, top, width: cw, height: ch }}>
          <motion.div style={{ x, y, scale, filter: camBlur, transformOrigin: `${LENS.cx * 100}% ${LENS.cy * 100}%` }} className="absolute inset-0 will-change-transform">
            <motion.div style={{ filter: intro.filter, scale: intro.scale, rotateX: tiltX, rotateY: tiltY, transformPerspective: 1800 }} className="absolute inset-0">
              {/* shot 1: from behind */}
              <motion.div style={{ x: rearX, opacity: rearOp, rotateY: rearRot, scale: rearScale, transformPerspective: 1800 }} className="absolute inset-0">
                <Image src={REAR.src} alt="" fill sizes={SIZES_REAR} className="select-none object-contain" draggable={false} />
              </motion.div>
              {/* shot 2: the front, with a still frame behind the lens glass and the light sweep on top */}
              <motion.div style={{ x: frontX, opacity: frontOp, rotateY: frontRot, transformPerspective: 1800 }} className="absolute inset-0">
                <LensFilm />
                <Image src={FRONT.src} alt={ALT} fill sizes={SIZES_FRONT} className="select-none object-contain" draggable={false} />
                {/* a brightened copy of the same photo, visible only inside a moving diagonal band */}
                <motion.div
                  aria-hidden
                  className="absolute inset-0"
                  style={{
                    maskImage: "linear-gradient(105deg, transparent 43%, #000 50%, transparent 57%)",
                    WebkitMaskImage: "linear-gradient(105deg, transparent 43%, #000 50%, transparent 57%)",
                    maskSize: "300% 100%",
                    WebkitMaskSize: "300% 100%",
                    maskRepeat: "no-repeat",
                    WebkitMaskRepeat: "no-repeat",
                    maskPosition: sweepMaskPos,
                    WebkitMaskPosition: sweepMaskPos,
                  }}
                >
                  <Image src={FRONT.src} alt="" fill sizes={SIZES_FRONT} className="select-none object-contain brightness-[2.1] contrast-[1.15]" draggable={false} />
                </motion.div>
              </motion.div>
            </motion.div>
          </motion.div>
        </div>

        {/* the film, seen through the lens glass; the mask follows the camera move until it fills the screen */}
        <motion.div aria-hidden style={{ clipPath: portalClip, opacity: portalOp }} className="absolute inset-0">
          <Film />
          <motion.div style={{ opacity: shade }} className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
        </motion.div>

        {/* close-up 1: the controls */}
        <motion.div
          style={{ opacity: c1Op, y: c1Y, ...(wide ? { left: Math.max(32, focus.x - K1 * CONTROLS.x * cw - sideCol - 40), top: "38%", width: sideCol } : {}) }}
          className={wide ? caption : captionSmall}
        >
          <p className="eyebrow text-gold-2">On set</p>
          <p className={`mt-2 font-display uppercase leading-[0.95] ${wide ? "text-[clamp(28px,2.5vw,44px)]" : "max-w-xl text-[clamp(30px,8vw,56px)]"}`}>Story before shots</p>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-bone/70">Every project starts with a narrative and a storyboard, so the film has a spine and not only pretty frames.</p>
        </motion.div>

        {/* close-up 2: the lens */}
        <motion.div
          style={{ opacity: c2Op, y: c2Y, ...(wide ? { left: Math.min(vw - sideCol - 32, focus.x + K2 * (1 - LENS.cx) * cw + 48), top: "38%", width: sideCol } : {}) }}
          className={wide ? caption : captionSmall}
        >
          <p className="eyebrow text-gold-2">The kit</p>
          <p className={`mt-2 font-display uppercase leading-[0.95] ${wide ? "text-[clamp(28px,2.5vw,44px)]" : "max-w-xl text-[clamp(30px,8vw,56px)]"}`}>Cinema-grade, end to end</p>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-bone/70">RED, Blackmagic and Sony FX cinema cameras, prime glass, gimbals and drones.</p>
        </motion.div>

        <motion.div style={{ opacity: endOp, y: endY }} className="wrap pointer-events-none absolute inset-x-0 bottom-0 pb-14 sm:pb-20">
          <p className="eyebrow text-gold-2">Through the lens</p>
          <h2 className="mt-3 max-w-4xl font-display text-[clamp(44px,7vw,112px)] uppercase leading-[0.92] text-white">Every frame, built in-house</h2>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-white/80">Concept, storyboard, shoot, drone, edit and the final grade, by the people who were behind the camera.</p>
        </motion.div>

        <motion.p aria-hidden style={{ opacity: hint }} className="absolute inset-x-0 bottom-8 text-center text-[12px] font-medium uppercase tracking-[0.25em] text-gold-2/80">
          <motion.span className="inline-block" initial={{ opacity: 0 }} animate={intro.seen ? { opacity: 1 } : undefined} transition={{ delay: 1.6, duration: 0.6 }}>
            Scroll ↓
          </motion.span>
        </motion.p>
      </div>
    </section>
  );
}

/** Reduced motion: the camera facing forward with the film in the lens, no pinning. */
function Still() {
  return (
    <section className="bg-ink py-24 text-bone">
      <div className="wrap">
        <div className="relative mx-auto w-full max-w-[1000px]" style={{ aspectRatio: `${ASPECT}` }}>
          <LensFilm live />
          <Image src={FRONT.src} alt={ALT} fill sizes="(min-width: 1100px) 1000px, 100vw" className="object-contain" />
        </div>
        <p className="eyebrow mt-10 text-gold-2">Through the lens</p>
        <h2 className="mt-3 font-display text-[clamp(44px,7vw,112px)] uppercase leading-[0.92]">Every frame, built in-house</h2>
      </div>
    </section>
  );
}
