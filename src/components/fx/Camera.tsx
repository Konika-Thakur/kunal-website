"use client";

// A real Sony α7 IV with FE 24–105 mm G lens, from two photos cut out of their white backgrounds:
// the rear three-quarter view opens the scene and the camera then turns to the front view.
// Photos: Bautsch, Wikimedia Commons, CC0 (public domain dedication):
//   File:Sony.alpha.7IV.G.24-105mm.DSC00147.png (rear) · File:Sony.alpha.7IV.G-Master.24-105mm.DSC00141.jpg (front)
//
// The lens glass came out transparent in the cut-out, so a film placed behind the photo shows
// through the real glass. Scrolling turns the camera, zooms into the lens and opens an iris
// onto the full-screen film. Same structure as an "open the laptop, zoom into the screen" hero.

import Image from "next/image";
import {
  animate, motion, useInView, useMotionTemplate, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform,
  type MotionValue,
} from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { full } from "../scroll3d";

const FRONT = { src: "/media/camera/sony-a7iv-front.webp", w: 2000, h: 1449 };
const REAR = { src: "/media/camera/sony-a7iv-rear.webp", w: 2000, h: 1411 };
const ASPECT = FRONT.w / FRONT.h;
// lens opening in the front photo, fitted to the inner edge of the filter ring (fractions of width / height)
const LENS = { cx: 1755 / 2000, cy: 1036 / 1449, rx: 113 / 2000, ry: 320 / 2000, rot: 18.3 };

const FILM = { src: "/media/video/showreel.mp4", poster: "/media/video/showreel-poster.webp" };
const INTRO_SECONDS = 2.4;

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

/** The film seen through the lens: an ellipse matching the glass, sitting behind the photo. */
function LensFilm({ glow, live = false }: { glow: MotionValue<number> | number; live?: boolean }) {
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
      {/* counter-rotated and oversized so the film stays level and fills the tilted ellipse */}
      <div className="absolute left-1/2 top-1/2 h-[120%] w-[340%] -translate-x-1/2 -translate-y-1/2" style={{ transform: `translate(-50%,-50%) rotate(${-LENS.rot}deg)` }}>
        {/* a still frame here; the one live video is the full-screen portal that takes over as the lens grows */}
        {live ? <Film /> : <Image src={FILM.poster} alt="" fill sizes="320px" className="object-cover" />}
      </div>
      <motion.span style={{ opacity: glow }} className="absolute inset-0 bg-[radial-gradient(circle_at_40%_35%,rgba(226,196,142,.35),transparent_60%)]" />
    </div>
  );
}

function useIntro(stage: React.RefObject<HTMLElement | null>, reduced: boolean) {
  const seen = useInView(stage, { once: true, amount: 0.35 });
  const [lit, setLit] = useState(false);
  const k = useMotionValue(0);
  useEffect(() => {
    if (reduced) { k.set(1); setLit(true); return; }
    if (!seen) return;
    const run = animate(k, 1, { duration: INTRO_SECONDS, ease: "linear", onComplete: () => setLit(true) });
    return () => run.stop();
  }, [seen, reduced, k]);
  // black body traced by a warm rim light, then the studio lights come up and the camera settles
  const bright = useTransform(k, [0, 0.2, 0.45, 0.55, 0.7, 0.9], [0, 0.05, 0.05, 0.3, 0.75, 1]);
  const rim = useTransform(k, [0, 0.2, 0.5, 0.85], [0, 1, 1, 0]);
  const rimLine = useTransform(rim, (v) => v * 2.5);
  const rimBlur = useTransform(rim, (v) => v * 34);
  const rimSoft = useTransform(rim, (v) => v * 0.8);
  const filter = useMotionTemplate`brightness(${bright}) drop-shadow(0 0 ${rimLine}px rgba(246,232,205,${rim})) drop-shadow(0 0 ${rimBlur}px rgba(200,164,106,${rimSoft}))`;
  const y = useTransform(k, [0, 0.45, 0.75, 1], [36, 24, 4, 0]);
  const scale = useTransform(k, [0, 0.45, 0.75, 1], [1.14, 1.11, 1.02, 1]);
  const style = lit ? { filter: "none", y: 0, scale: 1 } : { filter, y, scale };
  return { seen, style };
}

export default function Camera() {
  const reduced = !!useReducedMotion();
  return reduced ? <Still /> : <Pinned />;
}

function Pinned() {
  const ref = useRef<HTMLElement>(null);
  const sticky = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const { w: vw, h: vh } = useSize(sticky);
  const intro = useIntro(stage, false);

  const wide = vw >= 1024;
  const cw = Math.min(vw * (vw < 700 ? 0.94 : wide ? 0.62 : 0.74), vh * 0.66 * ASPECT, 1040);
  const ch = cw / ASPECT;
  // where the lens glass sits on screen before the zoom (the camera is centred in the sticky frame)
  const lx0 = (vw - cw) / 2 + LENS.cx * cw;
  const ly0 = (vh - ch) / 2 + LENS.cy * ch;
  const ew0 = LENS.rx * 2 * cw;
  const eh0 = LENS.ry * 2 * cw;
  // zoom at which the tilted lens ellipse fully covers the screen (checked at the four screen corners)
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

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 130, damping: 26, mass: 0.35 }) as MotionValue<number>;

  // 1 · turn from the rear view to the front view
  const rearRot = useTransform(p, ...full([0.06, 0.3], [0, 75]));
  const rearOp = useTransform(p, ...full([0.16, 0.27], [1, 0]));
  const frontRot = useTransform(p, ...full([0.18, 0.4], [-70, 0]));
  const frontOp = useTransform(p, ...full([0.18, 0.28], [0, 1]));
  const turnScale = useTransform(p, ...full([0.06, 0.4], [0.92, 1]));
  // 2 · fly into the lens: the lens slides to the centre early, then an exponential zoom carries on through it
  const z = useTransform(p, ...full([0.48, 0.88], [0, 1]));
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const push = (t: number) => smooth(Math.min(1, t / 0.45));
  const k = (t: number) => Math.pow(coverZoom, smooth(t));
  const scale = useTransform(z, (t) => k(t));
  const x = useTransform(z, (t) => (vw / 2 - lx0) * push(t));
  const y = useTransform(z, (t) => (vh / 2 - ly0) * push(t));
  // the lens ring blurs as it rushes past the edges of the screen
  const camBlurPx = useTransform(z, [0, 0.25, 0.75, 1], [0, 0, 14, 14]);
  const camBlur = useMotionTemplate`blur(${camBlurPx}px)`;
  const glow = useTransform(p, ...full([0.38, 0.55], [0, 1]));
  // 3 · one full-screen film, revealed through a mask that is exactly the lens glass on screen
  const portalClip = useTransform(z, (t) => {
    const kk = k(t);
    const cx = lx0 + (vw / 2 - lx0) * push(t);
    const cy = ly0 + (vh / 2 - ly0) * push(t);
    const ea = (ew0 / 2) * kk, eb = (eh0 / 2) * kk;
    const r = (LENS.rot * Math.PI) / 180;
    const f = (n: number) => n.toFixed(1);
    const x1 = cx + ea * Math.cos(r), y1 = cy + ea * Math.sin(r);
    const x2 = cx - ea * Math.cos(r), y2 = cy - ea * Math.sin(r);
    return `path("M ${f(x1)} ${f(y1)} A ${f(ea)} ${f(eb)} ${LENS.rot} 0 1 ${f(x2)} ${f(y2)} A ${f(ea)} ${f(eb)} ${LENS.rot} 0 1 ${f(x1)} ${f(y1)} Z")`;
  });
  // the small film inside the photo hands over to the full-screen film once the lens is a little bigger
  const portalOp = useTransform(z, [0, 0.08, 0.18, 1], [0, 0, 1, 1]);
  const shade = useTransform(p, ...full([0.86, 0.95], [0, 0.55]));
  // words
  const hint = useTransform(p, ...full([0, 0.06], [1, 0]));
  const capOp = useTransform(p, ...full([0.34, 0.42, 0.5, 0.56], [0, 1, 1, 0]));
  const capY = useTransform(p, ...full([0.34, 0.42], [30, 0]));
  const endOp = useTransform(p, ...full([0.88, 0.96], [0, 1]));
  const endY = useTransform(p, ...full([0.88, 0.96], [40, 0]));

  return (
    <section ref={ref} className="relative bg-ink text-bone" style={{ height: "420vh" }} aria-label="The camera behind the films">
      <div ref={sticky} className="sticky top-0 h-[100svh] overflow-hidden">
        {/* warm studio glow behind the camera */}
        <motion.div aria-hidden style={{ opacity: glow }} className="pointer-events-none absolute left-1/2 top-1/2 h-[70vh] w-[70vw] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(200,164,106,.22),transparent)] blur-2xl" />

        <div className="absolute inset-0 flex items-center justify-center">
          <div ref={stage} className="relative" style={{ width: cw, height: ch }}>
            <motion.div style={{ x, y, scale, filter: camBlur, transformOrigin: `${LENS.cx * 100}% ${LENS.cy * 100}%` }} className="absolute inset-0 will-change-transform">
              <motion.div style={intro.style} className="absolute inset-0 [perspective:1800px]">
                {/* rear view: what you see first */}
                <motion.div style={{ rotateY: rearRot, opacity: rearOp, scale: turnScale }} className="absolute inset-0">
                  <Image src={REAR.src} alt="" fill sizes="(min-width: 1200px) 1120px, 94vw" className="select-none object-contain" draggable={false} />
                </motion.div>
                {/* front view, with the film behind the lens glass */}
                <motion.div style={{ rotateY: frontRot, opacity: frontOp, scale: turnScale }} className="absolute inset-0">
                  <LensFilm glow={glow} />
                  <Image src={FRONT.src} alt="Sony α7 IV mirrorless camera with a 24–105 mm lens" fill sizes="(min-width: 1200px) 1120px, 94vw" className="select-none object-contain" draggable={false} />
                </motion.div>
              </motion.div>
            </motion.div>
          </div>
        </div>

        {/* the film, seen through the lens glass; the mask grows with the camera until it fills the screen */}
        <motion.div aria-hidden style={{ clipPath: portalClip, opacity: portalOp }} className="absolute inset-0">
          <Film />
          <motion.div style={{ opacity: shade }} className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
        </motion.div>

        <motion.div
          style={{ opacity: capOp, y: capY, ...(wide ? { width: Math.max(220, (vw - cw) / 2 - 56) } : {}) }}
          className={wide ? "pointer-events-none absolute left-8 top-[36%] xl:left-12" : "wrap pointer-events-none absolute inset-x-0 bottom-8 sm:bottom-12"}
        >
          <p className="eyebrow text-gold-2">The kit</p>
          <p className={`mt-2 font-display uppercase leading-[0.95] ${wide ? "text-[clamp(30px,2.6vw,46px)]" : "max-w-xl text-[clamp(32px,4.6vw,68px)]"}`}>Cinema-grade, end to end</p>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-bone/70">RED, Blackmagic and Sony FX cinema cameras, prime glass, gimbals and drones.</p>
        </motion.div>

        <motion.div style={{ opacity: endOp, y: endY }} className="wrap pointer-events-none absolute inset-x-0 bottom-0 pb-14 sm:pb-20">
          <p className="eyebrow text-gold-2">Through the lens</p>
          <h2 className="mt-3 max-w-4xl font-display text-[clamp(44px,7vw,112px)] uppercase leading-[0.92] text-white">Every frame, built in-house</h2>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-white/80">Concept, storyboard, shoot, drone, edit and the final grade, by the people who were behind the camera.</p>
        </motion.div>

        <motion.p aria-hidden style={{ opacity: hint }} className="absolute inset-x-0 bottom-8 text-center text-[12px] font-medium uppercase tracking-[0.25em] text-gold-2/80">
          <motion.span className="inline-block" initial={{ opacity: 0 }} animate={intro.seen ? { opacity: 1 } : undefined} transition={{ delay: 2.2, duration: 0.6 }}>
            Scroll to turn the camera ↓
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
          <LensFilm glow={0.6} live />
          <Image src={FRONT.src} alt="Sony α7 IV mirrorless camera with a 24–105 mm lens" fill sizes="(min-width: 1100px) 1000px, 100vw" className="object-contain" />
        </div>
        <p className="eyebrow mt-10 text-gold-2">Through the lens</p>
        <h2 className="mt-3 font-display text-[clamp(44px,7vw,112px)] uppercase leading-[0.92]">Every frame, built in-house</h2>
      </div>
    </section>
  );
}
