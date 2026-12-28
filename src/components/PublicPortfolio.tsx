"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Award,
  BriefcaseBusiness,
  Building2,
  Calendar,
  Cpu,
  Download,
  ExternalLink,
  Eye,
  FileCheck2,
  FileText,
  GraduationCap,
  Lock,
  Mail,
  MapPin,
  Phone,
  Shield,
  Sparkles,
} from "lucide-react";
import { ContactForm } from "@/components/ContactForm";
import { CookiePreferencesTrigger } from "@/components/CookieConsent";
import { DocumentModal } from "@/components/DocumentModal";
import { LiveIntegrationsBar } from "@/components/LiveIntegrationsBar";
import type {
  FileMeta,
  GitHubStatus,
  LinkedInStatus,
  PublicPortfolioPayload,
} from "@/lib/types";
import { formatBytes } from "@/lib/types";

interface PublicPortfolioProps {
  portfolio: PublicPortfolioPayload;
  github: GitHubStatus;
  linkedin: LinkedInStatus;
  databaseOffline?: boolean;
}

export function PublicPortfolio({
  portfolio,
  github,
  linkedin,
  databaseOffline = false,
}: PublicPortfolioProps) {
  const [previewDoc, setPreviewDoc] = useState<{
    title: string;
    subtitle?: string;
    file: FileMeta;
  } | null>(null);

  const { profile, certificates, markSheets, placements, resumes } = portfolio;
  const hasPublishedPlacement = placements.length > 0;
  const hasAnyPublishedContent =
    Boolean(profile) ||
    certificates.length > 0 ||
    markSheets.length > 0 ||
    hasPublishedPlacement ||
    resumes.length > 0;

  return (
    <div className="min-h-screen bg-canvas">
      {/* Header Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <a href="#top" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white shadow-xs">
              <Cpu className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-bold tracking-tight text-slate-900">
                {profile?.full_name || "ECE Portfolio"}
              </p>
              <p className="font-mono text-[10px] uppercase tracking-widest text-teal-700">
                {profile?.status_label || "Electronics & Comm."}
              </p>
            </div>
          </a>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
            {certificates.length > 0 && (
              <a href="#certificates" className="transition hover:text-teal-700">
                Certificates
              </a>
            )}
            {markSheets.length > 0 && (
              <a href="#mark-sheets" className="transition hover:text-teal-700">
                Mark Sheets
              </a>
            )}
            {hasPublishedPlacement && (
              <a href="#placement" className="transition hover:text-teal-700">
                Placement
              </a>
            )}
            {resumes.length > 0 && (
              <a href="#resumes" className="transition hover:text-teal-700">
                Resumes
              </a>
            )}
            <a href="#activity" className="transition hover:text-teal-700">
              Activity
            </a>
            <a href="#contact" className="transition hover:text-teal-700">
              Contact
            </a>
          </nav>

          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-teal-300 hover:bg-teal-50/60 hover:text-teal-800"
          >
            <Lock className="h-3.5 w-3.5" />
            Admin Panel
          </Link>
        </div>
      </header>

      <main id="top">
        {/* Hero / About Section */}
        <section className="pcb-grid border-b border-slate-200/80 bg-white/70">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
            {profile ? (
              <div className="grid items-center gap-10 lg:grid-cols-[1fr_280px]">
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 ring-1 ring-teal-200">
                      <GraduationCap className="h-3.5 w-3.5" />
                      {profile.status_label}
                    </span>
                    {profile.graduation_year && (
                      <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs font-medium text-slate-600">
                        Class of {profile.graduation_year}
                      </span>
                    )}
                    {profile.location && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                        <MapPin className="h-3 w-3" />
                        {profile.location}
                      </span>
                    )}
                  </div>

                  <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
                      {profile.full_name}
                    </h1>
                    {profile.headline && (
                      <p className="mt-3 text-lg font-medium text-teal-800">
                        {profile.headline}
                      </p>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                        Department
                      </p>
                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        {profile.department}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                        College / Institution
                      </p>
                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        {profile.college}
                      </p>
                    </div>
                  </div>

                  {profile.bio && (
                    <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                      {profile.bio}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    {profile.email && (
                      <a
                        href={`mailto:${profile.email}`}
                        className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800"
                      >
                        <Mail className="h-4 w-4" />
                        {profile.email}
                      </a>
                    )}
                    {profile.phone && (
                      <a
                        href={`tel:${profile.phone.replace(/\s+/g, "")}`}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 shadow-xs transition hover:border-teal-300 hover:bg-teal-50/40"
                      >
                        <Phone className="h-4 w-4 text-teal-700" />
                        {profile.phone}
                      </a>
                    )}
                    {resumes.length > 0 && (
                      <a
                        href="#resumes"
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition hover:bg-slate-50"
                      >
                        <Download className="h-4 w-4 text-teal-700" />
                        View Resumes ({resumes.length})
                      </a>
                    )}
                  </div>
                </div>

                {/* Profile Portrait Card */}
                <div className="mx-auto w-full max-w-[260px]">
                  <div className="overflow-hidden rounded-3xl border-2 border-white bg-white p-2 shadow-xl shadow-slate-900/8 ring-1 ring-slate-200">
                    {profile.profile_file ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={profile.profile_file.url}
                        alt={profile.full_name}
                        className="aspect-[4/5] w-full rounded-2xl object-cover"
                      />
                    ) : (
                      <div className="flex aspect-[4/5] w-full flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-teal-50 via-slate-50 to-slate-100 text-teal-800">
                        <Cpu className="h-14 w-14 opacity-70" />
                        <span className="mt-3 font-mono text-xs uppercase tracking-widest text-slate-500">
                          ECE Student
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="mt-3 flex items-center justify-center gap-2 font-mono text-[11px] text-slate-500">
                    <Shield className="h-3.5 w-3.5 text-teal-700" />
                    <span>Verified Published Profile</span>
                  </div>
                </div>
              </div>
            ) : (
              /* Admin Panel-First initial state before first Publish */
              <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white/95 p-8 text-center shadow-lg shadow-slate-900/5 sm:p-12">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 ring-1 ring-teal-200">
                  <Sparkles className="h-7 w-7" />
                </div>
                <p className="mt-4 font-mono text-xs font-semibold uppercase tracking-widest text-teal-700">
                  Admin Panel-First Workflow
                </p>
                <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Portfolio Content Is Currently in Draft Mode
                </h1>
                <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-slate-600">
                  Every profile update, certificate, mark sheet, placement status,
                  and resume is saved privately as a draft until the administrator
                  explicitly clicks <strong className="text-slate-900">Publish</strong>.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <Link
                    href="/admin/login"
                    className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800"
                  >
                    <Lock className="h-4 w-4" />
                    Sign In to Admin Panel
                  </Link>
                  <a
                    href="#contact"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    <Mail className="h-4 w-4" />
                    Send Inquiry
                  </a>
                </div>
              </div>
            )}

            {/* Minimal geometric signal trace accent */}
            <div className="mt-10 hidden overflow-hidden rounded-full sm:block">
              <svg
                viewBox="0 0 1200 18"
                className="h-4 w-full text-teal-700/20"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M0 9H240L260 2L280 16L300 4L320 14L340 9H780L798 3L816 15L834 9H1200"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
              </svg>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-6xl space-y-16 px-4 py-14 sm:px-6">
          {databaseOffline && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 sm:text-sm">
              <strong className="font-semibold">PostgreSQL Not Connected Yet:</strong>{" "}
              You are viewing the live Draft-Mode shell. Set <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">DATABASE_URL</code> in <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">.env</code> or run <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">docker compose up --build</code> to enable admin sign-in, uploads, and publishing.
            </div>
          )}

          {/* Placement Status — STRICTLY hidden unless at least 1 placement is published */}
          {hasPublishedPlacement && (
            <section id="placement" className="scroll-mt-24">
              <div className="mb-5 flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                  <BriefcaseBusiness className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-slate-900">
                    Placement Status
                  </h2>
                  <p className="text-xs text-slate-500">
                    Verified career placement details published by admin.
                  </p>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {placements.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/80 via-white to-white p-6 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                          Placed · {item.employment_type || "Full-Time"}
                        </span>
                        <h3 className="mt-3 text-xl font-bold text-slate-900">
                          {item.company_name}
                        </h3>
                        <p className="mt-0.5 text-sm font-semibold text-teal-800">
                          {item.role}
                        </p>
                      </div>
                      {item.package_lpa && (
                        <div className="rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-right">
                          <p className="font-mono text-[10px] uppercase text-slate-500">
                            Package
                          </p>
                          <p className="font-mono text-sm font-bold text-emerald-800">
                            {item.package_lpa}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                      {item.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-slate-400" />
                          {item.location}
                        </span>
                      )}
                      {item.placement_date && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          {item.placement_date}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="h-3.5 w-3.5 text-slate-400" />
                        Confirmed Offer
                      </span>
                    </div>

                    {item.status_note && (
                      <p className="mt-3 text-xs leading-relaxed text-slate-600">
                        {item.status_note}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* Certificates Section (with location tags) */}
          {certificates.length > 0 && (
            <section id="certificates" className="scroll-mt-24">
              <div className="mb-6 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <Award className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold tracking-tight text-slate-900">
                      Certificates &amp; Credentials
                    </h2>
                    <p className="text-xs text-slate-500">
                      Workshops, certifications, and technical achievements with location tags.
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs font-medium text-slate-600">
                  {certificates.length} published
                </span>
              </div>

              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {certificates.map((cert) => {
                  const isImage = cert.file?.mime_type.startsWith("image/");
                  return (
                    <article
                      key={cert.id}
                      className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md"
                    >
                      {cert.file && (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewDoc({
                              title: cert.title,
                              subtitle: cert.issuer,
                              file: cert.file!,
                            })
                          }
                          className="group relative flex h-44 w-full items-center justify-center overflow-hidden border-b border-slate-100 bg-slate-50"
                        >
                          {isImage ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={cert.file.url}
                              alt={cert.title}
                              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex flex-col items-center text-slate-500">
                              <FileText className="h-10 w-10 text-teal-700" />
                              <span className="mt-2 font-mono text-[11px] uppercase">
                                PDF Certificate
                              </span>
                            </div>
                          )}
                          <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-full bg-slate-900/75 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
                            <Eye className="h-3 w-3" />
                            Preview
                          </span>
                        </button>
                      )}

                      <div className="flex flex-1 flex-col p-5">
                        <div className="flex flex-wrap items-center gap-2">
                          {cert.location && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200">
                              <MapPin className="h-3 w-3" />
                              {cert.location}
                            </span>
                          )}
                          {cert.issue_date && (
                            <span className="font-mono text-[11px] text-slate-500">
                              {cert.issue_date}
                            </span>
                          )}
                        </div>

                        <h3 className="mt-3 text-base font-semibold text-slate-900">
                          {cert.title}
                        </h3>
                        <p className="mt-0.5 text-xs font-medium text-teal-800">
                          {cert.issuer}
                        </p>

                        {cert.description && (
                          <p className="mt-2.5 line-clamp-3 text-xs leading-relaxed text-slate-600">
                            {cert.description}
                          </p>
                        )}

                        <div className="mt-auto flex flex-wrap items-center gap-3 pt-4">
                          {cert.credential_id && (
                            <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-600">
                              ID: {cert.credential_id}
                            </span>
                          )}
                          {cert.credential_url && (
                            <a
                              href={cert.credential_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline"
                            >
                              Verify
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                          {cert.file && (
                            <a
                              href={cert.file.download_url}
                              className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                            >
                              <Download className="h-3.5 w-3.5" />
                              Save
                            </a>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* Mark Sheets Section */}
          {markSheets.length > 0 && (
            <section id="mark-sheets" className="scroll-mt-24">
              <div className="mb-6 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <FileCheck2 className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold tracking-tight text-slate-900">
                      College Mark Sheets
                    </h2>
                    <p className="text-xs text-slate-500">
                      Semester-wise academic performance records uploaded via admin panel.
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs font-medium text-slate-600">
                  {markSheets.length} semesters
                </span>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {markSheets.map((sheet) => (
                  <article
                    key={sheet.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-teal-200"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-teal-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-teal-800 ring-1 ring-teal-200">
                            {sheet.semester}
                          </span>
                          {sheet.academic_year && (
                            <span className="font-mono text-xs text-slate-500">
                              {sheet.academic_year}
                            </span>
                          )}
                        </div>
                        <h3 className="mt-2.5 text-base font-semibold text-slate-900">
                          {sheet.title}
                        </h3>
                        {sheet.remarks && (
                          <p className="mt-1 text-xs text-slate-600">
                            {sheet.remarks}
                          </p>
                        )}
                      </div>

                      {(sheet.sgpa || sheet.percentage) && (
                        <div className="flex shrink-0 flex-col gap-1.5 text-right">
                          {sheet.sgpa && (
                            <div className="rounded-lg bg-slate-50 px-2.5 py-1 ring-1 ring-slate-200">
                              <span className="block font-mono text-[9px] uppercase text-slate-500">
                                SGPA
                              </span>
                              <span className="font-mono text-sm font-bold text-slate-900">
                                {sheet.sgpa}
                              </span>
                            </div>
                          )}
                          {sheet.percentage && (
                            <div className="rounded-lg bg-slate-50 px-2.5 py-1 ring-1 ring-slate-200">
                              <span className="block font-mono text-[9px] uppercase text-slate-500">
                                Score
                              </span>
                              <span className="font-mono text-xs font-semibold text-teal-800">
                                {sheet.percentage}
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {sheet.file && (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
                        <span className="truncate font-mono text-[11px] text-slate-500">
                          {sheet.file.original_name} ·{" "}
                          {formatBytes(sheet.file.byte_size)}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewDoc({
                                title: sheet.title,
                                subtitle: sheet.semester,
                                file: sheet.file!,
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </button>
                          <a
                            href={sheet.file.download_url}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-800"
                          >
                            <Download className="h-3.5 w-3.5" />
                            Download
                          </a>
                        </div>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* Resumes Section (multiple files supported) */}
          {resumes.length > 0 && (
            <section id="resumes" className="scroll-mt-24">
              <div className="mb-6 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold tracking-tight text-slate-900">
                      Resumes &amp; CV Downloads
                    </h2>
                    <p className="text-xs text-slate-500">
                      Multiple tailored resume versions ready for download.
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs font-medium text-slate-600">
                  {resumes.length} {resumes.length === 1 ? "file" : "files"}
                </span>
              </div>

              <div className="space-y-3">
                {resumes.map((resume) => (
                  <article
                    key={resume.id}
                    className={`flex flex-col gap-4 rounded-2xl border bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between ${
                      resume.is_primary
                        ? "border-teal-300 ring-1 ring-teal-100"
                        : "border-slate-200"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-slate-900">
                          {resume.title}
                        </h3>
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                          {resume.version_label}
                        </span>
                        {resume.is_primary && (
                          <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800 ring-1 ring-teal-200">
                            Primary
                          </span>
                        )}
                      </div>
                      {resume.summary && (
                        <p className="mt-1 text-xs text-slate-600">
                          {resume.summary}
                        </p>
                      )}
                      {resume.file && (
                        <p className="mt-1.5 font-mono text-[11px] text-slate-400">
                          {resume.file.original_name} ·{" "}
                          {formatBytes(resume.file.byte_size)}
                        </p>
                      )}
                    </div>

                    {resume.file && (
                      <div className="flex shrink-0 items-center gap-2">
                        {resume.file.mime_type === "application/pdf" && (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewDoc({
                                title: resume.title,
                                subtitle: resume.version_label,
                                file: resume.file!,
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Preview
                          </button>
                        )}
                        <a
                          href={resume.file.download_url}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-teal-800"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download
                        </a>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* Live GitHub & LinkedIn Integrations */}
          <LiveIntegrationsBar
            initialGitHub={github}
            initialLinkedIn={linkedin}
          />

          {/* Contact Section */}
          <section id="contact" className="scroll-mt-24">
            <div className="grid gap-8 lg:grid-cols-[1fr_1.35fr]">
              <div className="space-y-4">
                <p className="font-mono text-xs font-semibold uppercase tracking-widest text-teal-700">
                  Contact &amp; Opportunities
                </p>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                  Get in Touch
                </h2>
                <p className="text-sm leading-relaxed text-slate-600">
                  Reach out for electronics internships, PCB &amp; embedded systems
                  collaborations, academic references, or placement interviews.
                </p>

                {profile && (profile.email || profile.phone || profile.college) && (
                  <div className="space-y-2.5 pt-2 text-sm text-slate-700">
                    {profile.email && (
                      <div className="flex items-center gap-2.5">
                        <Mail className="h-4 w-4 text-teal-700" />
                        <span>{profile.email}</span>
                      </div>
                    )}
                    {profile.phone && (
                      <div className="flex items-center gap-2.5">
                        <Phone className="h-4 w-4 text-teal-700" />
                        <span>{profile.phone}</span>
                      </div>
                    )}
                    {profile.college && (
                      <div className="flex items-center gap-2.5">
                        <GraduationCap className="h-4 w-4 text-teal-700" />
                        <span>{profile.college}</span>
                      </div>
                    )}
                  </div>
                )}

                {!hasAnyPublishedContent && (
                  <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                    Tip: Once you publish your Hero/About profile in the Admin
                    Panel, your contact details will also appear here automatically.
                  </p>
                )}
              </div>

              <ContactForm />
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:px-6">
          <p>
            © {new Date().getFullYear()}{" "}
            {profile?.full_name || "ECE Student Portfolio"} · Powered by Next.js,
            PostgreSQL &amp; Docker
          </p>
          <div className="flex items-center gap-4">
            <CookiePreferencesTrigger />
            <Link href="/admin" className="transition hover:text-teal-700">
              Admin Sign In
            </Link>
          </div>
        </div>
      </footer>

      {previewDoc && (
        <DocumentModal
          title={previewDoc.title}
          subtitle={previewDoc.subtitle}
          file={previewDoc.file}
          onClose={() => setPreviewDoc(null)}
        />
      )}
    </div>
  );
}
