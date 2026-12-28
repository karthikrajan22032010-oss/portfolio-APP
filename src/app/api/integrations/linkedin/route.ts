import { NextResponse } from "next/server";
import { fetchLinkedInStatus } from "@/lib/integrations";

export const dynamic = "force-dynamic";

export async function GET() {
  const status = await fetchLinkedInStatus();
  return NextResponse.json(status, {
    headers: { "Cache-Control": "public, max-age=120" },
  });
}
