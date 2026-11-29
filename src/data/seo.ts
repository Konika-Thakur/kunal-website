import { founder, studio } from "./site";

/** The site's public address. Set NEXT_PUBLIC_SITE_URL in Vercel when a custom domain is added. */
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://odyra-studio.vercel.app").replace(/\/$/, "");

/**
 * Business details for Google (schema.org structured data), so search results and Maps can show
 * Odyra Studio as a local business with its services, phone and social profiles.
 */
export const businessJsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  "@id": `${siteUrl}/#business`,
  name: studio.name,
  description: studio.tagline,
  url: siteUrl,
  logo: `${siteUrl}/icon.svg`,
  image: `${siteUrl}/media/video/home-reel-poster.jpg`,
  telephone: studio.phone,
  email: studio.email,
  address: {
    "@type": "PostalAddress",
    addressLocality: "Gurugram",
    addressRegion: "Haryana",
    addressCountry: "IN",
  },
  areaServed: ["Delhi NCR", "India", "International"],
  founder: { "@type": "Person", name: founder.name, jobTitle: "Creative Director & Cinematographer" },
  sameAs: [studio.instagram, studio.linkedin, studio.linktree],
  knowsAbout: ["Wedding films", "Wedding photography", "Hotel and property films", "Brand films", "Corporate event coverage", "Drone cinematography"],
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "Film and photography services",
    itemListElement: [
      "Wedding films & photography",
      "Property & hospitality films",
      "Brand films & reels",
      "Corporate & event coverage",
    ].map((name) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name } })),
  },
};
