import { ImageResponse } from "next/og";
import { getPublishedSettings } from "@/lib/portfolio";
import { DEFAULT_PUBLISHED_SETTINGS } from "@/lib/themes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default async function Icon() {
  let primary = DEFAULT_PUBLISHED_SETTINGS.primary_color;
  let accent = DEFAULT_PUBLISHED_SETTINGS.accent_color;
  try {
    const settings = await getPublishedSettings();
    primary = settings.primary_color;
    accent = settings.accent_color;
  } catch {
    // use defaults if DB unavailable
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 16,
          background: primary,
          position: "relative",
        }}
      >
        <div
          style={{
            width: 34,
            height: 34,
            borderRadius: 8,
            border: "3px solid #ffffff",
            background: "rgba(255,255,255,0.16)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#ffffff",
            fontSize: 16,
            fontWeight: 800,
            letterSpacing: -0.5,
          }}
        >
          EC
        </div>
        <div
          style={{
            position: "absolute",
            top: 9,
            right: 9,
            width: 9,
            height: 9,
            borderRadius: 99,
            background: accent,
            border: "2px solid #ffffff",
          }}
        />
      </div>
    ),
    { ...size },
  );
}
