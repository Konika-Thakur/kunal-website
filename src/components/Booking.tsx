"use client";

// "Book a shoot": a form in a pop-up, opened from any Book button on the site.
// It posts to /api/bookings. If saving fails, the visitor is offered WhatsApp with the same details filled in.

import { AnimatePresence, motion } from "framer-motion";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useId, useMemo, useState } from "react";
import { LIMITS, SHOOT_TYPES, SHOOT_TYPE_FOR_PATH, prettyRange } from "@/data/booking";
import { studio, whatsapp } from "@/data/site";
import { Portal, useModal } from "./media";

const BookingContext = createContext<{ open: () => void }>({ open: () => {} });
export const useBooking = () => useContext(BookingContext);

/** Any element that opens the booking form. */
export function BookButton({ className = "", children }: { className?: string; children: React.ReactNode }) {
  const { open } = useBooking();
  return (
    <button type="button" onClick={open} className={className}>
      {children}
    </button>
  );
}

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const open = useCallback(() => setOpen(true), []);
  const close = useCallback(() => setOpen(false), []);
  const value = useMemo(() => ({ open }), [open]);
  return (
    <BookingContext.Provider value={value}>
      {children}
      <BookingModal open={isOpen} onClose={close} />
    </BookingContext.Provider>
  );
}

/* ----------------------------------------------------------------------------------------------- */
/* Date range calendar: first click sets the start, second click sets the end.                      */
/* ----------------------------------------------------------------------------------------------- */

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const todayIso = () => {
  const t = new Date();
  return iso(t.getFullYear(), t.getMonth(), t.getDate());
};

function RangeCalendar({ from, to, onChange }: { from: string; to: string; onChange: (from: string, to: string) => void }) {
  const today = todayIso();
  const [view, setView] = useState(() => {
    const t = new Date();
    return { y: t.getFullYear(), m: t.getMonth() };
  });
  const first = (new Date(view.y, view.m, 1).getDay() + 6) % 7; // Monday first
  const days = new Date(view.y, view.m + 1, 0).getDate();
  const atStart = iso(view.y, view.m, 1) <= today.slice(0, 8) + "01";
  const move = (step: number) => setView((v) => { const d = new Date(v.y, v.m + step, 1); return { y: d.getFullYear(), m: d.getMonth() }; });

  const pick = (day: string) => {
    if (!from || to) onChange(day, ""); // start a new range
    else if (day < from) onChange(day, "");
    else onChange(from, day);
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <button type="button" onClick={() => move(-1)} disabled={atStart} aria-label="Previous month" className="grid h-10 w-10 place-items-center rounded-full border border-white/20 transition enabled:hover:bg-white enabled:hover:text-ink disabled:opacity-25">←</button>
        <p className="font-display text-xl uppercase tracking-[0.06em]" aria-live="polite">{MONTHS[view.m]} {view.y}</p>
        <button type="button" onClick={() => move(1)} aria-label="Next month" className="grid h-10 w-10 place-items-center rounded-full border border-white/20 transition hover:bg-white hover:text-ink">→</button>
      </div>
      <div className="mt-4 grid grid-cols-7 text-center text-[10px] font-medium uppercase tracking-[0.14em] text-bone-dim">
        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => <span key={d} className="py-1.5">{d}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-y-1">
        {Array.from({ length: first }, (_, i) => <span key={`b${i}`} />)}
        {Array.from({ length: days }, (_, i) => {
          const day = iso(view.y, view.m, i + 1);
          const past = day < today;
          const end = to || from;
          const isEdge = day === from || day === to;
          const inRange = !!from && day > from && day < end;
          return (
            <button
              key={day}
              type="button"
              disabled={past}
              onClick={() => pick(day)}
              aria-label={`${i + 1} ${MONTHS[view.m]} ${view.y}${isEdge ? ", selected" : ""}`}
              aria-pressed={isEdge || inRange}
              className={`h-10 text-[14px] tabular-nums transition ${
                isEdge ? "rounded-full bg-gold font-semibold text-ink" : inRange ? "bg-gold/20 text-bone" : past ? "text-white/20" : "rounded-full text-bone hover:bg-white/10"
              } ${day === today && !isEdge ? "underline decoration-gold decoration-2 underline-offset-4" : ""}`}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      <p className="mt-4 min-h-[1.5em] text-[13px] text-bone-dim">
        {!from ? "Tap your shoot date. For several days, tap the first day and then the last." : !to ? `${prettyRange(from, from)} selected. Tap an end date for a longer shoot.` : `${prettyRange(from, to)} selected.`}
      </p>
    </div>
  );
}

/* ----------------------------------------------------------------------------------------------- */
/* The pop-up form                                                                                  */
/* ----------------------------------------------------------------------------------------------- */

const field = "mt-2 w-full border-b border-white/25 bg-transparent py-3 text-[16px] text-bone outline-none transition placeholder:text-white/30 focus:border-gold-2";
const label = "block text-[11px] font-medium uppercase tracking-[0.2em] text-bone-dim";

type Status = "idle" | "sending" | "done" | "failed";

function BookingModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  useModal(open, onClose);
  return (
    <Portal>
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Book a shoot"
            data-modal
            data-lenis-prevent
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[95] overflow-y-auto overscroll-contain bg-black/80 backdrop-blur-sm"
            onClick={onClose}
          >
            <div className="flex min-h-full items-center justify-center p-3 sm:p-8">
              <motion.div
                initial={{ y: 40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 20, opacity: 0 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="relative w-full max-w-5xl border border-white/10 bg-ink-2 text-bone shadow-[0_40px_120px_-20px_rgba(0,0,0,.9)]"
                onClick={(e) => e.stopPropagation()}
              >
                <BookingForm onClose={onClose} />
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Portal>
  );
}

function BookingForm({ onClose }: { onClose: () => void }) {
  const path = usePathname();
  const id = useId();
  const [startedAt] = useState(() => Date.now());
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [shootType, setShootType] = useState<string>(SHOOT_TYPE_FOR_PATH[path] ?? "");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [message, setMessage] = useState("");
  const [company, setCompany] = useState(""); // hidden from people; bots fill it in
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<Status>("idle");
  const [problem, setProblem] = useState("");
  // an error disappears as soon as its field is edited
  const clear = (k: string) => setErrors((e) => (e[k] ? { ...e, [k]: "" } : e));

  const summary = `Hi Odyra Studio! I'd like to book a shoot.\nName: ${name}\nPhone: ${phone}\nShoot: ${shootType}\nDates: ${from ? prettyRange(from, to || from) : "to be decided"}${message ? `\nNote: ${message}` : ""}`;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const found: Record<string, string> = {};
    if (name.trim().length < 2) found.name = "Please enter your name.";
    if (!/^\+?\d{7,15}$/.test(phone.replace(/[\s\-().]/g, ""))) found.phone = "Please enter a valid phone number.";
    if (!shootType) found.shootType = "Please choose a shoot type.";
    if (!from) found.dates = "Please pick your shoot date.";
    setErrors(found);
    if (Object.keys(found).length) return;

    setStatus("sending");
    setProblem("");
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, shootType, dateFrom: from, dateTo: to || from, message, company, startedAt }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) return setStatus("done");
      if (data.errors) setErrors(data.errors);
      setProblem(data.error || "Something went wrong.");
      setStatus(res.status === 400 ? "idle" : "failed");
    } catch {
      setProblem("We couldn't reach the server. Check your connection and try again.");
      setStatus("failed");
    }
  }

  const closeButton = (
    <button type="button" onClick={onClose} className="absolute right-4 top-4 z-10 text-[11px] font-semibold uppercase tracking-[0.25em] text-bone/70 transition hover:text-bone sm:right-6 sm:top-6">
      Close ✕
    </button>
  );

  if (status === "done") {
    return (
      <div className="p-8 sm:p-14">
        {closeButton}
        <p className="eyebrow text-gold-2">Request received</p>
        <h2 className="mt-4 font-display text-[clamp(40px,6vw,84px)] uppercase leading-[0.92]">Thank you, {name.trim().split(/\s+/)[0]}</h2>
        <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-bone/75">
          We have your request for a <span className="text-bone">{shootType.toLowerCase()}</span> on <span className="text-bone">{prettyRange(from, to || from)}</span>. We will call you on {phone} to talk it through.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <a href={whatsapp(summary)} target="_blank" rel="noopener noreferrer" className="rounded-full bg-gold px-7 py-3.5 text-[12px] font-semibold uppercase tracking-[0.22em] text-ink transition hover:bg-gold-2">
            Also message us on WhatsApp →
          </a>
          <button type="button" onClick={onClose} className="rounded-full border border-bone/30 px-7 py-3.5 text-[12px] font-semibold uppercase tracking-[0.22em] transition hover:bg-bone hover:text-ink">
            Done
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="grid lg:grid-cols-[1.05fr_1fr]">
      {closeButton}
      <div className="p-6 pt-14 sm:p-10 sm:pt-12">
        <p className="eyebrow text-gold-2">Book a shoot</p>
        <h2 className="mt-3 font-display text-[clamp(36px,4.6vw,64px)] uppercase leading-[0.92]">Tell us about it</h2>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-bone/65">Share the basics and we will call you back. Prefer to talk now? Call {studio.phone}.</p>

        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          <div>
            <label className={label} htmlFor={`${id}-name`}>Your name</label>
            <input id={`${id}-name`} className={field} value={name} onChange={(e) => { setName(e.target.value); clear("name"); }} maxLength={LIMITS.name} autoComplete="name" aria-invalid={!!errors.name} aria-describedby={errors.name ? `${id}-name-e` : undefined} />
            {errors.name && <p id={`${id}-name-e`} className="mt-1.5 text-[13px] text-red-300">{errors.name}</p>}
          </div>
          <div>
            <label className={label} htmlFor={`${id}-phone`}>Contact number</label>
            <input id={`${id}-phone`} className={field} value={phone} onChange={(e) => { setPhone(e.target.value); clear("phone"); }} maxLength={LIMITS.phone} type="tel" inputMode="tel" autoComplete="tel" placeholder="+91" aria-invalid={!!errors.phone} aria-describedby={errors.phone ? `${id}-phone-e` : undefined} />
            {errors.phone && <p id={`${id}-phone-e`} className="mt-1.5 text-[13px] text-red-300">{errors.phone}</p>}
          </div>
        </div>

        <div className="mt-6">
          <label className={label} htmlFor={`${id}-type`}>Shoot type</label>
          <select id={`${id}-type`} className={`${field} cursor-pointer appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%228%22><path d=%22M1 1l5 5 5-5%22 fill=%22none%22 stroke=%22%23e2c48e%22 stroke-width=%221.6%22/></svg>')] bg-[right_4px_center] bg-no-repeat pr-8`} value={shootType} onChange={(e) => { setShootType(e.target.value); clear("shootType"); }} aria-invalid={!!errors.shootType} aria-describedby={errors.shootType ? `${id}-type-e` : undefined}>
            <option value="" disabled className="bg-ink-2">Choose one</option>
            {SHOOT_TYPES.map((t) => <option key={t} value={t} className="bg-ink-2 text-bone">{t}</option>)}
          </select>
          {errors.shootType && <p id={`${id}-type-e`} className="mt-1.5 text-[13px] text-red-300">{errors.shootType}</p>}
        </div>

        <div className="mt-6">
          <label className={label} htmlFor={`${id}-msg`}>Anything we should know <span className="normal-case tracking-normal text-white/35">(optional)</span></label>
          <textarea id={`${id}-msg`} className={`${field} min-h-[96px] resize-y`} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={LIMITS.message} placeholder="Venue, city, number of guests, the look you have in mind…" />
        </div>

        {/* not for people: hidden from sight and from screen readers */}
        <div aria-hidden className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
          <label>Company<input tabIndex={-1} autoComplete="off" value={company} onChange={(e) => setCompany(e.target.value)} /></label>
        </div>
      </div>

      <div className="border-t border-white/10 bg-ink p-6 sm:p-10 lg:border-l lg:border-t-0 lg:pt-12">
        <p className={label}>Shoot dates</p>
        <div className="mt-4">
          <RangeCalendar from={from} to={to} onChange={(f, t) => { setFrom(f); setTo(t); clear("dates"); }} />
        </div>
        {errors.dates && <p className="mt-1 text-[13px] text-red-300">{errors.dates}</p>}

        {problem && (
          <p role="alert" className="mt-6 border border-red-300/30 p-4 text-[14px] leading-relaxed text-red-200">
            {problem}
            {status === "failed" && (
              <> <a className="underline" href={whatsapp(summary)} target="_blank" rel="noopener noreferrer">Send these details on WhatsApp instead</a>.</>
            )}
          </p>
        )}

        <button type="submit" disabled={status === "sending"} className="mt-8 w-full rounded-full bg-gold px-8 py-4 text-[12px] font-semibold uppercase tracking-[0.22em] text-ink transition hover:bg-gold-2 disabled:opacity-60">
          {status === "sending" ? "Sending…" : "Send booking request →"}
        </button>
        <p className="mt-4 text-center text-[12px] leading-relaxed text-bone-dim">We use these details only to reply to your enquiry.</p>
      </div>
    </form>
  );
}
