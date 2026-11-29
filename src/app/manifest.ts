import type { MetadataRoute } from "next";
import { studio } from "@/data/site";

// Served at /manifest.webmanifest — name, colours and icons for "Add to home screen".
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${studio.name} — Cinematic Films & Photography`,
    short_name: studio.name,
    description: studio.tagline,
    start_url: "/",
    display: "standalone",
    background_color: "#0b0a09",
    theme_color: "#0b0a09",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
