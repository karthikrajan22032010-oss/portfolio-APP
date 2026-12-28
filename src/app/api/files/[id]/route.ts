import { NextResponse, type NextRequest } from "next/server";
import { getSessionFromToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { ensureDatabaseReady } from "@/lib/bootstrap";
import { query } from "@/lib/db";
import { isValidUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid file ID." }, { status: 400 });
  }

  await ensureDatabaseReady();

  const res = await query<{
    original_name: string;
    mime_type: string;
    byte_size: number;
    data: Buffer;
    is_published: boolean;
  }>(
    `SELECT original_name, mime_type, byte_size, data, is_published
     FROM uploaded_files
     WHERE id = $1
     LIMIT 1`,
    [id],
  );

  const file = res.rows[0];
  if (!file) {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }

  // Strictly block anonymous access to unpublished (draft) files.
  if (!file.is_published) {
    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    const admin = await getSessionFromToken(token);
    if (!admin) {
      return NextResponse.json({ error: "File not found." }, { status: 404 });
    }
  }

  const download = request.nextUrl.searchParams.get("download") === "1";
  const safeHeaderName = file.original_name.replace(/"/g, "");
  const isInlineSafe =
    file.mime_type.startsWith("image/") || file.mime_type === "application/pdf";
  const disposition =
    download || !isInlineSafe
      ? `attachment; filename="${safeHeaderName}"`
      : `inline; filename="${safeHeaderName}"`;

  return new NextResponse(new Uint8Array(file.data), {
    status: 200,
    headers: {
      "Content-Type": file.mime_type,
      "Content-Length": String(file.byte_size),
      "Content-Disposition": disposition,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "frame-ancestors 'self'",
      "Cache-Control": file.is_published
        ? "private, max-age=300, must-revalidate"
        : "private, no-store",
    },
  });
}
