import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Award,
  Calendar,
  Download,
  ExternalLink,
  MapPin,
  Trophy,
} from "lucide-react";
import { getPublishedCertificateById } from "@/lib/portfolio";
import { awardTierLabel, institutionLabel } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const cert = await getPublishedCertificateById(id).catch(() => null);
  if (!cert) {
    return { title: "Certificate Not Found" };
  }
  const description = [
    cert.issuer,
    institutionLabel(cert.institution_level),
    cert.award_tier === "first_prize" ? "First Prize" : awardTierLabel(cert.award_tier),
    cert.location,
    cert.issue_date,
  ]
    .filter(Boolean)
    .join(" · ");

  return {
    title: cert.title,
    description,
    openGraph: {
      title: `${cert.title} · ${cert.issuer}`,
      description,
      type: "article",
      images:
        cert.file && cert.file.mime_type.startsWith("image/")
          ? [{ url: cert.file.url, alt: cert.title }]
          : [{ url: "/opengraph-image", width: 1200, height: 630, alt: cert.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: cert.title,
      description,
      images:
        cert.file && cert.file.mime_type.startsWith("image/")
          ? [cert.file.url]
          : ["/twitter-image"],
    },
  };
}

export default async function CertificatePermalinkPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const cert = await getPublishedCertificateById(id);
  if (!cert) notFound();

  const isImage = cert.file?.mime_type.startsWith("image/");
  const isPdf = cert.file?.mime_type === "application/pdf";

  return (
    <div className="min-h-screen bg-canvas px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <Link
          href="/#certificates"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-800 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Portfolio
        </Link>

        <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg">
          <div className="border-b border-slate-100 p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 ring-1 ring-teal-200">
                <Award className="h-3.5 w-3.5" />
                {institutionLabel(cert.institution_level)}
              </span>
              {cert.award_tier === "first_prize" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900 ring-1 ring-amber-300">
                  <Trophy className="h-3.5 w-3.5" />
                  1st Prize
                </span>
              )}
              {cert.location && (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700">
                  <MapPin className="h-3.5 w-3.5" />
                  {cert.location}
                </span>
              )}
              {cert.issue_date && (
                <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-500">
                  <Calendar className="h-3.5 w-3.5" />
                  {cert.issue_date}
                </span>
              )}
            </div>

            <h1 className="mt-4 text-2xl font-bold text-slate-900 sm:text-3xl">
              {cert.title}
            </h1>
            <p className="mt-1 text-base font-medium text-teal-800">
              {cert.issuer}
            </p>
            {cert.description && (
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {cert.description}
              </p>
            )}

            <div className="mt-5 flex flex-wrap gap-2">
              {cert.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] text-slate-600"
                >
                  #{tag}
                </span>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              {cert.file && (
                <a
                  href={cert.file.download_url}
                  className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  <Download className="h-4 w-4" />
                  Download Certificate
                </a>
              )}
              {cert.credential_url && (
                <a
                  href={cert.credential_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Verify Credential
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>

          {cert.file && (
            <div className="bg-slate-100 p-4 sm:p-6">
              {isImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={cert.file.url}
                  alt={cert.title}
                  className="mx-auto max-h-[65vh] w-auto rounded-xl bg-white object-contain shadow-md"
                />
              ) : isPdf ? (
                <iframe
                  src={cert.file.url}
                  title={cert.title}
                  className="h-[65vh] w-full rounded-xl border border-slate-200 bg-white"
                />
              ) : null}
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
