import type { Metadata } from "next";
import { cookies } from "next/headers";
import { prettyRange, type Booking } from "@/data/booking";
import { ADMIN_COOKIE, adminConfigured, isAuthed } from "@/lib/admin";
import { listBookings, storageReady } from "@/lib/bookings";

export const metadata: Metadata = { title: "Booking requests", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const received = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
const waLink = (b: Booking) => `https://wa.me/${b.phone.replace(/\D/g, "").replace(/^0+/, "").replace(/^(\d{10})$/, "91$1")}`;

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const authed = isAuthed((await cookies()).get(ADMIN_COOKIE)?.value);

  if (!authed) {
    return (
      <main id="main" className="flex min-h-[100svh] items-center justify-center bg-ink px-5 text-bone">
        <form method="post" action="/api/admin/login" className="w-full max-w-sm">
          <p className="eyebrow text-gold">Odyra Studio</p>
          <h1 className="mt-3 font-display text-5xl uppercase leading-none">Booking requests</h1>
          {!adminConfigured() ? (
            <p className="mt-6 text-bone/70">No admin password is set for this site yet.</p>
          ) : (
            <>
              <label className="mt-8 block text-[11px] font-medium uppercase tracking-[0.2em] text-bone-dim" htmlFor="password">Password</label>
              <input id="password" name="password" type="password" required autoComplete="current-password" className="mt-2 w-full border-b border-white/25 bg-transparent py-3 text-[16px] outline-none focus:border-gold-2" />
              {error && <p className="mt-3 text-sm text-red-300">{error === "wait" ? "Too many attempts. Try again in a few minutes." : "That password isn't right."}</p>}
              <button className="mt-8 rounded-full bg-gold px-8 py-3.5 text-[12px] font-semibold uppercase tracking-[0.22em] text-ink transition hover:bg-gold-2">Sign in</button>
            </>
          )}
        </form>
      </main>
    );
  }

  const bookings = await listBookings();
  return (
    <main id="main" className="min-h-[100svh] bg-ink text-bone">
      <div className="wrap py-14">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow text-gold">Odyra Studio</p>
            <h1 className="mt-3 font-display text-[clamp(40px,6vw,80px)] uppercase leading-none">Booking requests</h1>
            <p className="mt-3 text-bone/70">{bookings.length} {bookings.length === 1 ? "request" : "requests"}, newest first. Times are India time.</p>
          </div>
          <div className="flex gap-3">
            <a href="/api/admin/bookings.csv" className="rounded-full border border-bone/30 px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] transition hover:bg-bone hover:text-ink">Download CSV</a>
            <form method="post" action="/api/admin/login">
              <input type="hidden" name="action" value="logout" />
              <button className="rounded-full border border-bone/30 px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] transition hover:bg-bone hover:text-ink">Sign out</button>
            </form>
          </div>
        </div>

        {!storageReady() && <p className="mt-8 border border-red-300/40 p-4 text-red-200">Booking storage is not connected, so new requests are not being saved.</p>}

        {bookings.length === 0 ? (
          <p className="mt-16 text-bone/60">No requests yet. They appear here as soon as someone submits the form.</p>
        ) : (
          <ul className="mt-10 border-t border-white/10">
            {bookings.map((b) => (
              <li key={b.id} className="grid gap-x-8 gap-y-2 border-b border-white/10 py-6 md:grid-cols-[1.1fr_1.2fr_2fr]">
                <div>
                  <p className="font-display text-2xl uppercase leading-tight">{b.name}</p>
                  <p className="mt-1 text-[15px]">
                    <a className="link-u" href={`tel:${b.phone}`}>{b.phone}</a>
                    <span className="text-bone-dim"> · </span>
                    <a className="link-u text-gold-2" href={waLink(b)} target="_blank" rel="noopener noreferrer">WhatsApp</a>
                  </p>
                  <p className="mt-1 text-[12px] text-bone-dim">Received {received(b.createdAt)}</p>
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-gold">{b.shootType}</p>
                  <p className="mt-1.5 text-[16px]">{prettyRange(b.dateFrom, b.dateTo)}</p>
                </div>
                <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-bone/75">{b.message || <span className="text-bone-dim">No message</span>}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
