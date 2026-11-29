import { NextResponse } from "next/server";
import { ADMIN_COOKIE, passwordMatches, sessionCookie } from "@/lib/admin";
import { clientIp, rateLimited } from "@/lib/bookings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const back = (req: Request, query = "") => NextResponse.redirect(new URL(`/admin/bookings${query}`, req.url), 303);

export async function POST(req: Request) {
  if (rateLimited(`login:${clientIp(req)}`, 8, 10 * 60_000)) return back(req, "?error=wait");
  const form = await req.formData();
  if (form.get("action") === "logout") {
    const res = back(req);
    res.cookies.set({ name: ADMIN_COOKIE, value: "", path: "/", maxAge: 0 });
    return res;
  }
  if (!passwordMatches(String(form.get("password") ?? ""))) return back(req, "?error=1");
  const res = back(req);
  res.cookies.set(sessionCookie());
  return res;
}
