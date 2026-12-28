import { NextResponse } from "next/server";
import { getPublishedPortfolio } from "@/lib/portfolio";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const portfolio = await getPublishedPortfolio();
    return NextResponse.json(portfolio, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("Failed to fetch published portfolio:", err);
    return NextResponse.json(
      { error: "Unable to load portfolio data." },
      { status: 500 },
    );
  }
}
