"use client";

import Link from "next/link";
import { useEffect } from "react";

/** Shown if a page crashes while rendering, instead of a blank screen. */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="main" className="flex min-h-[100svh] items-center bg-ink text-bone">
      <div className="wrap py-32">
        <p className="eyebrow text-gold">Something went wrong</p>
        <h1 className="mt-5 font-display text-[clamp(48px,8vw,120px)] uppercase leading-[0.9]">We lost that shot</h1>
        <p className="mt-6 max-w-md text-[17px] leading-relaxed text-bone/70">This page failed to load. Try again, or head back to the home page.</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <button onClick={reset} className="rounded-full bg-gold px-7 py-3.5 text-[12px] font-semibold uppercase tracking-[0.22em] text-ink transition hover:bg-gold-2">
            Try again
          </button>
          <Link href="/" className="rounded-full border border-bone/30 px-7 py-3.5 text-[12px] font-semibold uppercase tracking-[0.22em] transition hover:border-bone hover:bg-bone hover:text-ink">
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
