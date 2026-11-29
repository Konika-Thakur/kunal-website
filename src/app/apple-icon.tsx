import { ImageResponse } from "next/og";

// Home-screen icon for iPhone/iPad, drawn to match icon.svg (a gold lens ring on black).
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0b0a09" }}>
        <div style={{ width: 96, height: 96, borderRadius: 96, border: "14px solid #c8a46a", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ width: 22, height: 22, borderRadius: 22, background: "#efe9df" }} />
        </div>
      </div>
    ),
    size,
  );
}
