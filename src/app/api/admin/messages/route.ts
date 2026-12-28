import { NextResponse, type NextRequest } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { isValidUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (auth.errorResponse) return auth.errorResponse;

  const res = await query<{
    id: string;
    sender_name: string;
    sender_email: string;
    subject: string;
    message: string;
    email_sent: boolean;
    delivery_status: string;
    created_at: Date;
  }>("SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 200");

  return NextResponse.json({
    items: res.rows.map((r) => ({
      ...r,
      created_at: r.created_at.toISOString(),
    })),
  });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdmin(request, { checkOrigin: true });
  if (auth.errorResponse) return auth.errorResponse;

  const id = request.nextUrl.searchParams.get("id") || "";
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid message ID." }, { status: 400 });
  }

  const res = await query(
    "DELETE FROM contact_messages WHERE id = $1 RETURNING subject",
    [id],
  );
  if (res.rowCount === 0) {
    return NextResponse.json({ error: "Message not found." }, { status: 404 });
  }

  await logAuditEvent({
    userId: auth.admin.id,
    action: "DELETE",
    entityType: "contact_message",
    entityId: id,
    summary: `Deleted contact message "${res.rows[0].subject}".`,
  });

  return NextResponse.json({ ok: true });
}
