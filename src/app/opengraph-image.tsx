import { ImageResponse } from "next/og";
import { siteConfig } from "@/data/site";

export const alt = `${siteConfig.brand} — ${siteConfig.categoryLine}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          backgroundColor: "#0E0D0C",
          color: "#F7F7F2",
          border: "12px solid #C8914A",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            fontSize: 22,
            letterSpacing: "0.2em",
            textTransform: "uppercase",
            color: "#C8914A",
          }}
        >
          <span>{siteConfig.categoryLine}</span>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "18px",
          }}
        >
          <div
            style={{
              fontSize: 80,
              fontWeight: 700,
              letterSpacing: "0.02em",
              lineHeight: 0.96,
              textTransform: "uppercase",
            }}
          >
            {siteConfig.brand}
          </div>
          <div
            style={{
              fontSize: 28,
              color: "rgba(247, 247, 242, 0.78)",
            }}
          >
            {siteConfig.servicesLine}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 19,
            letterSpacing: "0.08em",
            color: "rgba(247, 247, 242, 0.65)",
          }}
        >
          <span>{siteConfig.address}</span>
          <span>{siteConfig.phoneDisplay}</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
