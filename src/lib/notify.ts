// Server only: emails the studio when a booking request arrives.
// Sends through Gmail using an app password (GMAIL_USER + GMAIL_APP_PASSWORD). Does nothing until both are set.

import nodemailer from "nodemailer";
import { prettyRange, type Booking } from "@/data/booking";
import { siteUrl } from "@/data/seo";

const ALERT_TO = process.env.BOOKING_ALERT_TO || "kunalnagiawork@gmail.com";

export const emailReady = () => !!process.env.GMAIL_USER && !!process.env.GMAIL_APP_PASSWORD;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ");

/** Never throws: a failed email must not fail the booking, which is already saved. */
export async function sendBookingAlert(b: Booking) {
  if (!emailReady()) return false;
  const digits = b.phone.replace(/\D/g, "");
  const wa = `https://wa.me/${digits.length === 10 ? "91" + digits : digits}`;
  const rows: [string, string][] = [
    ["Name", b.name],
    ["Contact number", b.phone],
    ["Shoot type", b.shootType],
    ["Dates", prettyRange(b.dateFrom, b.dateTo)],
    ["Message", b.message || "(none)"],
    ["Received", new Date(b.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) + " IST"],
  ];
  const admin = `${siteUrl}/admin/bookings`;
  try {
    const transport = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD!.replace(/\s/g, "") },
    });
    await transport.sendMail({
      from: `"Odyra Studio website" <${process.env.GMAIL_USER}>`,
      to: ALERT_TO,
      subject: oneLine(`New booking request: ${b.name} · ${b.shootType} · ${prettyRange(b.dateFrom, b.dateTo)}`),
      text: `${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\nWhatsApp them: ${wa}\nAll requests: ${admin}\n`,
      html: `<div style="font-family:Arial,sans-serif;font-size:15px;color:#111">
<h2 style="margin:0 0 12px">New booking request</h2>
<table cellpadding="6" style="border-collapse:collapse">${rows
        .map(([k, v]) => `<tr><td style="color:#666;vertical-align:top">${k}</td><td style="white-space:pre-wrap"><b>${esc(v)}</b></td></tr>`)
        .join("")}</table>
<p><a href="${wa}">Reply on WhatsApp</a> &nbsp;·&nbsp; <a href="tel:${esc(b.phone.replace(/[^\d+]/g, ""))}">Call</a> &nbsp;·&nbsp; <a href="${admin}">See all requests</a></p>
</div>`,
    });
    return true;
  } catch (e) {
    console.error("booking alert email failed", e);
    return false;
  }
}
