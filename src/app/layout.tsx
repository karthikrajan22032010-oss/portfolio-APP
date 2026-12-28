import type { Metadata } from "next";
import { CookieConsent } from "@/components/CookieConsent";
import "./globals.css";

export const metadata: Metadata = {
  title: "ECE Student Portfolio | Electronics & Communication Engineering",
  description:
    "Admin Panel-First portfolio showcasing verified certificates, college mark sheets, placement status, resumes, and live engineering activity.",
};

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
