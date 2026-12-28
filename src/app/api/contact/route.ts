import { NextResponse, type NextRequest } from "next/server";
import { assertSameOrigin } from "@/lib/auth";
import { ensureDatabaseReady } from "@/lib/bootstrap";
import { query } from "@/lib/db";
import { sendContactViaSendGrid } from "@/lib/integrations";
import { contactSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

// Basic in-memory rate limit to prevent contact form spam.
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 5;
const submissions = new Map<string, { count: number; resetAt: number }>();

export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json(
      { error: "Cross-origin request blocked." },
      { status: 403 },
    );
  }

  const fwd = request.headers.get("x-forwarded-for");
  const ip = fwd ? fwd.split(",")[0]?.trim() || "unknown" : "unknown";
  const now = Date.now();
  const entry = submissions.get(ip);
  if (entry && entry.resetAt > now && entry.count >= RATE_MAX) {
    return NextResponse.json(
      { error: "Too many messages sent. Please wait a few minutes." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid contact form data." },
      { status: 400 },
    );
  }

  if (!entry || entry.resetAt <= now) {
    submissions.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
  } else {
    entry.count += 1;
  }

  await ensureDatabaseReady();

  const mail = await sendContactViaSendGrid({
    senderName: parsed.data.sender_name,
    senderEmail: parsed.data.sender_email,
    subject: parsed.data.subject,
    message: parsed.data.message,
  });

  await query(
    `INSERT INTO contact_messages (
      sender_name, sender_email, subject, message, email_sent, delivery_status
    ) VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      parsed.data.sender_name,
      parsed.data.sender_email,
      parsed.data.subject,
      parsed.data.message,
      mail.sent,
      mail.status,
    ],
  );

  return NextResponse.json(
    {
      ok: true,
      emailSent: mail.sent,
      message: mail.sent
        ? "Thank you! Your message has been sent and logged."
        : "Thank you! Your message has been saved securely for the portfolio owner.",
    },
    { status: 201 },
  );
}
