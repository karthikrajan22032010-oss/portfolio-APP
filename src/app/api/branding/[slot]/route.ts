import fs from "node:fs";
import path from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import { ensureDatabaseReady } from "@/lib/bootstrap";
import { query } from "@/lib/db";
import type { SiteSettingsData } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slot: string }> },
) {
  const { slot } = await context.params;
  if (slot !== "public-logo" && slot !== "admin-logo") {
    return NextResponse.json({ error: "Unknown branding slot." }, { status: 404 });
  }

  const field =
    slot === "public-logo" ? "public_logo_file_id" : "admin_logo_file_id";
  const fallbackFile =
    slot === "public-logo" ? "public-logo.svg" : "admin-logo.svg";

  try {
    await ensureDatabaseReady();
    const res = await query<{ published_snapshot: Partial<SiteSettingsData> | null }>(
      `SELECT published_snapshot
       FROM site_settings
       WHERE id = 1 AND is_published = TRUE AND published_snapshot IS NOT NULL`,
    );
    const fileId = res.rows[0]?.published_snapshot?.[field] ?? null;

    if (fileId) {
      const fileRes = await query<{
        mime_type: string;
        byte_size: number;
        data: Buffer;
      }>(
        `SELECT mime_type, byte_size, data
         FROM uploaded_files
         WHERE id = $1 AND is_published = TRUE
         LIMIT 1`,
        [fileId],
      );
      const file = fileRes.rows[0];
      if (file) {
        return new NextResponse(new Uint8Array(file.data), {
          status: 200,
          headers: {
            "Content-Type": file.mime_type,
            "Content-Length": String(file.byte_size),
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "public, max-age=120, must-revalidate",
          },
        });
      }
    }
  } catch {
    // Fall back gracefully to built-in SVG emblem if DB is offline.
  }

  const svgPath = path.join(process.cwd(), "public", "branding", fallbackFile);
  const svg = fs.readFileSync(svgPath);
  return new NextResponse(new Uint8Array(svg), {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=300",
    },
  });
}
