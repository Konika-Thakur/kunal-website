// Server only: validating and storing booking requests.
// Production stores each request as a row in a Neon Postgres database (DATABASE_URL, set by the Vercel integration).
// Local development writes to .data/bookings/ instead.

import { neon } from "@neondatabase/serverless";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { LIMITS, SHOOT_TYPES, type Booking, type BookingInput } from "@/data/booking";

const LOCAL_DIR = path.join(process.cwd(), ".data", "bookings");

const hasDb = () => !!process.env.DATABASE_URL;
const localMode = () => !hasDb() && (process.env.NODE_ENV !== "production" || process.env.BOOKINGS_LOCAL === "1");

/** False when the site is live but no storage has been connected: requests must not be silently dropped. */
export const storageReady = () => hasDb() || localMode();

let ready: Promise<unknown> | null = null;
/** The SQL client, with the table created on first use. */
async function db() {
  const sql = neon(process.env.DATABASE_URL!);
  ready ??= sql`CREATE TABLE IF NOT EXISTS bookings (
    id uuid PRIMARY KEY,
    created_at timestamptz NOT NULL,
    name text NOT NULL,
    phone text NOT NULL,
    shoot_type text NOT NULL,
    date_from date NOT NULL,
    date_to date NOT NULL,
    message text NOT NULL DEFAULT ''
  )`.catch((e) => { ready = null; throw e; });
  await ready;
  return sql;
}

const isoDay = /^\d{4}-\d{2}-\d{2}$/;
const toDate = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d ? dt : null;
};
const clean = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, max) : "");

export function validateBooking(input: unknown): { ok: true; value: BookingInput } | { ok: false; errors: Record<string, string> } {
  const b = (input ?? {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};

  const name = clean(b.name, LIMITS.name);
  if (name.length < 2) errors.name = "Please enter your name.";

  const phone = clean(b.phone, LIMITS.phone);
  if (!/^\+?\d{7,15}$/.test(phone.replace(/[\s\-().]/g, ""))) errors.phone = "Please enter a valid phone number, with country code if outside India.";

  const shootType = clean(b.shootType, 60);
  if (!(SHOOT_TYPES as readonly string[]).includes(shootType)) errors.shootType = "Please choose a shoot type.";

  const dateFrom = clean(b.dateFrom, 10);
  const dateTo = clean(b.dateTo, 10) || dateFrom;
  const from = isoDay.test(dateFrom) ? toDate(dateFrom) : null;
  const to = isoDay.test(dateTo) ? toDate(dateTo) : null;
  const day = 86_400_000;
  if (!from || !to) errors.dates = "Please pick your shoot date, or a start and end date.";
  else if (from.getTime() < Date.now() - 2 * day) errors.dates = "The shoot date can't be in the past.";
  else if (to < from) errors.dates = "The end date can't be before the start date.";
  else if (to.getTime() - from.getTime() > 366 * day || from.getTime() > Date.now() + 3 * 366 * day) errors.dates = "Please pick dates within the next three years, up to a year apart.";

  const message = clean(b.message, LIMITS.message);

  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: { name, phone, shootType, dateFrom, dateTo, message } };
}

export async function saveBooking(value: BookingInput): Promise<Booking> {
  const booking: Booking = { ...value, id: randomUUID(), createdAt: new Date().toISOString() };
  if (hasDb()) {
    const sql = await db();
    await sql`INSERT INTO bookings (id, created_at, name, phone, shoot_type, date_from, date_to, message)
      VALUES (${booking.id}, ${booking.createdAt}, ${booking.name}, ${booking.phone}, ${booking.shootType}, ${booking.dateFrom}, ${booking.dateTo}, ${booking.message})`;
  } else if (localMode()) {
    const file = `${booking.createdAt.replace(/[:.]/g, "-")}-${booking.id}.json`;
    await fs.mkdir(LOCAL_DIR, { recursive: true });
    await fs.writeFile(path.join(LOCAL_DIR, file), JSON.stringify(booking, null, 2), "utf8");
  } else {
    throw new Error("Booking storage is not configured");
  }
  return booking;
}

/** Every stored request, newest first. */
export async function listBookings(): Promise<Booking[]> {
  if (hasDb()) {
    const sql = await db();
    const rows = await sql`SELECT id, created_at, name, phone, shoot_type, to_char(date_from, 'YYYY-MM-DD') AS date_from,
      to_char(date_to, 'YYYY-MM-DD') AS date_to, message FROM bookings ORDER BY created_at DESC LIMIT 5000`;
    return rows.map((r) => ({
      id: r.id as string,
      createdAt: new Date(r.created_at as string).toISOString(),
      name: r.name as string,
      phone: r.phone as string,
      shootType: r.shoot_type as string,
      dateFrom: r.date_from as string,
      dateTo: r.date_to as string,
      message: r.message as string,
    })) as Booking[];
  }
  const out: Booking[] = [];
  if (localMode()) {
    const files = await fs.readdir(LOCAL_DIR).catch(() => [] as string[]);
    for (const f of files) {
      if (!f.endsWith(".json")) continue;
      try {
        out.push(JSON.parse(await fs.readFile(path.join(LOCAL_DIR, f), "utf8")) as Booking);
      } catch { /* skip an unreadable file */ }
    }
  }
  return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Small in-memory limiter (per server instance): at most `max` hits per `windowMs` for a key. */
const hits = new Map<string, number[]>();
export function rateLimited(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > max;
}

export const clientIp = (req: Request) => (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
