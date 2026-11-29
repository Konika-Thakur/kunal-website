import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import { arch, display, sans, serif, tech } from "./fonts";
import { BookingProvider } from "@/components/Booking";
import SmoothScroll from "@/components/SmoothScroll";
import { studio } from "@/data/site";
import { businessJsonLd, siteUrl } from "@/data/seo";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Odyra Studio — Cinematic Films & Photography", template: "%s — Odyra Studio" },
  description: `${studio.tagline} Founded by Kunal Nagia, based in ${studio.city}.`,
  applicationName: studio.name,
  openGraph: {
    title: "Odyra Studio",
    siteName: studio.name,
    description: studio.tagline,
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Odyra Studio — cinematic films and photography" }],
    type: "website",
    locale: "en_IN",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#0b0a09" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable} ${serif.variable} ${arch.variable} ${tech.variable}`}>
      <body className="grain">
        <a href="#main" className="skip-link">Skip to content</a>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(businessJsonLd) }} />
        <SmoothScroll>
          <BookingProvider>{children}</BookingProvider>
        </SmoothScroll>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
