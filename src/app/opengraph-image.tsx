import { ImageResponse } from "next/og";
import { query } from "@/lib/db";
import { getPublishedPortfolio } from "@/lib/portfolio";
import { DEFAULT_PUBLISHED_SETTINGS, isDarkHex } from "@/lib/themes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const alt = "ECE Student Portfolio Preview";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

async function loadPublishedLogoDataUri(
  fileId: string | null,
): Promise<string | null> {
  if (!fileId) return null;
  try {
    const res = await query<{ mime_type: string; data: Buffer }>(
      `SELECT mime_type, data
       FROM uploaded_files
       WHERE id = $1 AND is_published = TRUE
       LIMIT 1`,
      [fileId],
    );
    const row = res.rows[0];
    if (!row || !row.mime_type.startsWith("image/")) return null;
    if (row.mime_type === "image/webp") return null; // satori supports PNG/JPEG reliably
    return `data:${row.mime_type};base64,${row.data.toString("base64")}`;
  } catch {
    return null;
  }
}

export default async function OpenGraphImage() {
  let name = "ECE Student Portfolio";
  let status = "Diploma ECE Student";
  let department = "Electronics & Communication Engineering";
  let college = "Verified Academic & Technical Showcase";
  let certCount = 0;
  let sheetCount = 0;
  let primary = DEFAULT_PUBLISHED_SETTINGS.primary_color;
  let accent = DEFAULT_PUBLISHED_SETTINGS.accent_color;
  let canvas = "#0f172a";
  let logoUri: string | null = null;

  try {
    const portfolio = await getPublishedPortfolio();
    primary = portfolio.settings.primary_color;
    accent = portfolio.settings.accent_color;
    canvas = isDarkHex(portfolio.settings.canvas_color)
      ? portfolio.settings.canvas_color
      : "#0f172a";
    certCount = portfolio.certificates.length;
    sheetCount = portfolio.markSheets.length;
    logoUri = await loadPublishedLogoDataUri(
      portfolio.settings.public_logo_file_id,
    );

    if (portfolio.profile) {
      name = portfolio.profile.full_name || name;
      status = portfolio.profile.status_label || status;
      department = portfolio.profile.department || department;
      college = portfolio.profile.college || college;
    }
  } catch {
    // Graceful fallback when DB is unreachable.
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: `linear-gradient(135deg, ${canvas} 0%, ${primary} 150%)`,
          color: "#f8fafc",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {/* Top Row: Logo + Status Pill */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            {logoUri ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUri}
                alt="Portfolio logo"
                width={68}
                height={68}
                style={{
                  borderRadius: 18,
                  objectFit: "cover",
                  border: "2px solid rgba(255,255,255,0.28)",
                }}
              />
            ) : (
              <div
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: 18,
                  background: primary,
                  border: "2px solid rgba(255,255,255,0.35)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 28,
                  fontWeight: 800,
                  color: "#ffffff",
                }}
              >
                EC
              </div>
            )}
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span
                style={{
                  fontSize: 20,
                  fontWeight: 700,
                  letterSpacing: 1.5,
                  textTransform: "uppercase",
                  color: "#99f6e4",
                }}
              >
                {status}
              </span>
              <span style={{ fontSize: 16, color: "rgba(241,245,249,0.75)" }}>
                Electronics &amp; Communication Engineering
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "10px 20px",
              borderRadius: 999,
              border: `1px solid ${accent}`,
              background: "rgba(15,23,42,0.55)",
              fontSize: 18,
              fontWeight: 600,
              color: "#fde68a",
            }}
          >
            Published Portfolio
          </div>
        </div>

        {/* Center Title */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: -1.2,
              maxWidth: 980,
            }}
          >
            {name}
          </div>
          <div style={{ fontSize: 28, color: "#cbd5e1", fontWeight: 500 }}>
            {department}
          </div>
          <div style={{ fontSize: 22, color: "rgba(203,213,225,0.85)" }}>
            {college}
          </div>
        </div>

        {/* Bottom Stats Bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255,255,255,0.16)",
            paddingTop: 26,
            fontSize: 20,
            color: "#e2e8f0",
          }}
        >
          <div style={{ display: "flex", gap: 36 }}>
            <span>{certCount} Verified Certificates</span>
            <span>{sheetCount} Academic Mark Sheets</span>
          </div>
          <span style={{ color: "#99f6e4", fontWeight: 600 }}>
            Verified · Draft-to-Publish
          </span>
        </div>
      </div>
    ),
    { ...size },
  );
}
