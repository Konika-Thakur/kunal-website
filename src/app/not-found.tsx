import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import { nav } from "@/data/site";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <>
      <Header theme="dark" overVideo={false} />
      <main id="main" className="flex min-h-[100svh] items-center bg-ink text-bone">
        <div className="wrap py-32">
          <p className="eyebrow text-gold">Error 404</p>
          <h1 className="mt-5 font-display text-[clamp(56px,10vw,150px)] uppercase leading-[0.9]">This frame is missing</h1>
          <p className="mt-6 max-w-md text-[17px] leading-relaxed text-bone/70">The page you were looking for has moved or never existed. Pick up the story from one of these.</p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/" className="rounded-full bg-gold px-7 py-3.5 text-[12px] font-semibold uppercase tracking-[0.22em] text-ink transition hover:bg-gold-2">
              Back to home
            </Link>
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className="rounded-full border border-bone/30 px-7 py-3.5 text-[12px] font-semibold uppercase tracking-[0.22em] transition hover:border-bone hover:bg-bone hover:text-ink">
                {n.label}
              </Link>
            ))}
          </div>
        </div>
      </main>
    </>
  );
}
