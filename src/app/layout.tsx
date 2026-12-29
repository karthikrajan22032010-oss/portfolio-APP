import type { Metadata } from "next";
import { CookieConsent } from "@/components/CookieConsent";
import { getPublishedPortfolio } from "@/lib/portfolio";
import "./globals.css";

function getSafeMetadataBase(): URL {
  const raw = process.env.APP_URL?.trim();
  if (raw) {
    try {
      return new URL(raw);
    } catch {
      // fall back cleanly
    }
  }
  return new URL("http://localhost:3000");
}

export async function generateMetadata(): Promise<Metadata> {
  const metadataBase = getSafeMetadataBase();
  let title = "ECE Student Portfolio | Electronics & Communication Engineering";
  let description =
    "Portfolio showcasing verified certificates, college mark sheets, resumes, and live engineering activity.";
  let iconUrl = "/api/branding/public-logo";

  try {
    const portfolio = await getPublishedPortfolio();
    if (portfolio.profile?.full_name) {
      title = `${portfolio.profile.full_name} · ${portfolio.profile.status_label || "ECE Portfolio"}`;
      description =
        portfolio.profile.headline ||
        `${portfolio.profile.department} at ${portfolio.profile.college}`.trim() ||
        description;
    }
    if (portfolio.settings.public_logo_url) {
      iconUrl = portfolio.settings.public_logo_url;
    }
  } catch {
    // Keep clean defaults when DB is offline during build/preview.
  }

  return {
    metadataBase,
    title: {
      default: title,
      template: "%s | ECE Portfolio",
    },
    description,
    icons: {
      icon: [{ url: iconUrl }],
      shortcut: [{ url: iconUrl }],
      apple: [{ url: "/icon" }],
    },
    openGraph: {
      title,
      description,
      type: "profile",
      url: "/",
      siteName: "ECE Student Portfolio",
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/twitter-image"],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-canvas text-ink antialiased selection:bg-teal-100 selection:text-teal-900">
        {children}
        <CookieConsent />
      </body>
    </html>
  );
}
