import { cookies } from "next/headers";
import { ADMIN_COOKIE, isAuthed } from "@/lib/admin";
import { listBookings } from "@/lib/bookings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// quote every cell, and neutralise cells a spreadsheet would run as a formula
const cell = (v: string) => `"${(/^[=+\-@]/.test(v) ? "'" + v : v).replace(/"/g, '""')}"`;

export async function GET() {
  if (!isAuthed((await cookies()).get(ADMIN_COOKIE)?.value)) return new Response("Not signed in", { status: 401 });
  const rows = await listBookings();
  const lines = [
    ["Received (UTC)", "Name", "Phone", "Shoot type", "From", "To", "Message"].map(cell).join(","),
    ...rows.map((b) => [b.createdAt, b.name, b.phone, b.shootType, b.dateFrom, b.dateTo, b.message].map(cell).join(",")),
  ];
  return new Response("﻿" + lines.join("\r\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="odyra-bookings.csv"', "Cache-Control": "no-store" },
  });
}
