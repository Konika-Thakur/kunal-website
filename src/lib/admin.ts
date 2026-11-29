// Server only: the single-password sign-in for the bookings page.
// The password lives in the ADMIN_PASSWORD environment variable; the cookie holds a keyed hash, never the password.

import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_COOKIE = "odyra_admin";
export const adminConfigured = () => !!process.env.ADMIN_PASSWORD;

const sessionToken = () => createHmac("sha256", process.env.ADMIN_PASSWORD ?? "").update("odyra-admin-session-v1").digest("hex");
const sha = (s: string) => createHash("sha256").update(s).digest();

export function passwordMatches(candidate: string) {
  if (!adminConfigured()) return false;
  return timingSafeEqual(sha(candidate), sha(process.env.ADMIN_PASSWORD as string));
}

export function isAuthed(cookieValue: string | undefined) {
  if (!adminConfigured() || !cookieValue) return false;
  const a = Buffer.from(cookieValue);
  const b = Buffer.from(sessionToken());
  return a.length === b.length && timingSafeEqual(a, b);
}

export const sessionCookie = () => ({
  name: ADMIN_COOKIE,
  value: sessionToken(),
  httpOnly: true,
  secure: process.env.NODE_ENV === "production" && process.env.BOOKINGS_LOCAL !== "1",
  sameSite: "strict" as const,
  path: "/",
  maxAge: 60 * 60 * 24 * 7,
});
