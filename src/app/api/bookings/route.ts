import { after, NextResponse } from "next/server";
import { clientIp, rateLimited, saveBooking, storageReady, validateBooking } from "@/lib/bookings";
import { sendBookingAlert } from "@/lib/notify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Receives the "Book a shoot" form. */
export async function POST(req: Request) {
  if (rateLimited(`book:${clientIp(req)}`, 5, 10 * 60_000)) {
    return NextResponse.json({ error: "Too many requests. Please try again in a few minutes, or message us on WhatsApp." }, { status: 429 });
  }

  const raw = await req.text();
  if (raw.length > 6000) return NextResponse.json({ error: "That message is too long." }, { status: 413 });
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  // Bots fill every field and submit instantly. Answer "ok" so they move on, but store nothing.
  const tooFast = typeof body.startedAt === "number" && Date.now() - body.startedAt < 1500;
  if (body.company || tooFast) return NextResponse.json({ ok: true }, { status: 200 });

  const result = validateBooking(body);
  if (!result.ok) return NextResponse.json({ error: "Please check the highlighted fields.", errors: result.errors }, { status: 400 });

  if (!storageReady()) return NextResponse.json({ error: "Bookings can't be saved right now. Please message us on WhatsApp." }, { status: 503 });

  try {
    const saved = await saveBooking(result.value);
    // Email the studio once the reply has gone out, so a slow mail server never delays the visitor.
    after(() => sendBookingAlert(saved));
    return NextResponse.json({ ok: true, id: saved.id }, { status: 201 });
  } catch (e) {
    console.error("booking save failed", e);
    return NextResponse.json({ error: "We couldn't save your request. Please try again, or message us on WhatsApp." }, { status: 500 });
  }
}
