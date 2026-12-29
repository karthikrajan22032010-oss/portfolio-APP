"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Award,
  BriefcaseBusiness,
  Building2,
  Calendar,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Eye,
  FileCheck2,
  FileText,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  School,
  Share2,
  Shield,
  Trophy,
} from "lucide-react";
import { ContactForm } from "@/components/ContactForm";
import { CookiePreferencesTrigger } from "@/components/CookieConsent";
import { DocumentModal } from "@/components/DocumentModal";
import { LiveIntegrationsBar } from "@/components/LiveIntegrationsBar";
import { RevealSection } from "@/components/RevealSection";
import { TiltCard } from "@/components/TiltCard";
import { buildThemeCssVars, isDarkHex } from "@/lib/themes";
import type {
  FileMeta,
  GitHubStatus,
  LinkedInStatus,
  PublicPortfolioPayload,
} from "@/lib/types";
import { awardTierLabel, formatBytes, institutionLabel } from "@/lib/types";

const Hero3DScene = dynamic(
  () => import("@/components/Hero3DScene").then((m) => m.Hero3DScene),
  { ssr: false },
);

interface PublicPortfolioProps {
  portfolio: PublicPortfolioPayload;
  github: GitHubStatus;
  linkedin: LinkedInStatus;
  databaseOffline?: boolean;
}

type CertViewTab = "all" | "timeline" | "college" | "school" | "first_prize";

type PublicCert = PublicPortfolioPayload["certificates"][number];

function CertCard({
  cert,
  tiltEnabled,
  onPreview,
}: {
  cert: PublicCert;
  tiltEnabled: boolean;
  onPreview: (doc: { title: string; subtitle?: string; file: FileMeta }) => void;
}) {
  const isImage = cert.file?.mime_type.startsWith("image/");
  return (
    <TiltCard enabled={tiltEnabled} maxTilt={5} className="h-full">
      <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--theme-line)] bg-[var(--theme-surface)] shadow-xs transition hover:shadow-lg">
        {cert.file && (
          <button
            type="button"
            onClick={() =>
              onPreview({
                title: cert.title,
                subtitle: cert.issuer,
                file: cert.file!,
              })
            }
            className="group relative flex h-44 w-full items-center justify-center overflow-hidden border-b border-[var(--theme-line)] bg-[var(--theme-surface-alt)]"
          >
            {isImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={cert.file.url}
                alt={cert.title}
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
            ) : (
              <div className="flex flex-col items-center opacity-80">
                <FileText
                  className="h-10 w-10"
                  style={{ color: "var(--theme-primary)" }}
                />
                <span className="mt-2 font-mono text-[11px] uppercase text-[var(--theme-ink-muted)]">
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
          <div className="flex flex-wrap items-center gap-1.5">
            {cert.award_tier === "first_prize" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 ring-1 ring-amber-300">
                <Trophy className="h-3 w-3" />
                1st Prize
              </span>
            )}
            {cert.award_tier !== "first_prize" &&
              cert.award_tier !== "participation" && (
                <span className="rounded-full bg-[var(--theme-accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--theme-accent)]">
                  {awardTierLabel(cert.award_tier)}
                </span>
              )}
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--theme-primary-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--theme-primary)]">
              {cert.institution_level === "school" ? (
                <School className="h-3 w-3" />
              ) : (
                <GraduationCap className="h-3 w-3" />
              )}
              {institutionLabel(cert.institution_level)}
            </span>
            {cert.location && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--theme-surface-alt)] px-2.5 py-0.5 text-[11px] text-[var(--theme-ink-muted)]">
                <MapPin className="h-3 w-3" />
                {cert.location}
              </span>
            )}
          </div>

          <h3 className="mt-3 text-base font-semibold text-[var(--theme-ink)]">
            {cert.title}
          </h3>
          <p
            className="mt-0.5 text-xs font-medium"
            style={{ color: "var(--theme-primary)" }}
          >
            {cert.issuer}
          </p>
          {cert.issue_date && (
            <p className="mt-1 inline-flex items-center gap-1 font-mono text-[11px] text-[var(--theme-ink-muted)]">
              <Calendar className="h-3 w-3" />
              {cert.issue_date}
            </p>
          )}

          {cert.description && (
            <p className="mt-2.5 line-clamp-3 text-xs leading-relaxed text-[var(--theme-ink-muted)]">
              {cert.description}
            </p>
          )}

          {cert.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {cert.tags.slice(0, 4).map((tag) => (
                <span
                  key={tag}
                  className="rounded bg-[var(--theme-surface-alt)] px-2 py-0.5 font-mono text-[10px] text-[var(--theme-ink-muted)]"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          <div className="mt-auto flex flex-wrap items-center gap-3 pt-4">
            <Link
              href={`/certificates/${cert.id}`}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--theme-ink-muted)] hover:text-[var(--theme-primary)]"
              title="Open shareable certificate card"
            >
              <Share2 className="h-3.5 w-3.5" />
              Share
            </Link>
            {cert.credential_url && (
              <a
                href={cert.credential_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium hover:underline"
                style={{ color: "var(--theme-primary)" }}
              >
                Verify
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
            {cert.file && (
              <a
                href={cert.file.download_url}
                className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-[var(--theme-ink-muted)] hover:text-[var(--theme-ink)]"
              >
                <Download className="h-3.5 w-3.5" />
                Save
              </a>
            )}
          </div>
        </div>
      </article>
    </TiltCard>
  );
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
  const [certTab, setCertTab] = useState<CertViewTab>("all");
  const [activeTag, setActiveTag] = useState<string>("all");
  const [expandedSheetId, setExpandedSheetId] = useState<string | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        setIsScrolled(window.scrollY > 220);
        ticking = false;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const { profile, settings, certificates, markSheets, placements, resumes } =
    portfolio;
  const hasPublishedPlacement = placements.length > 0;
  const darkTheme = isDarkHex(settings.canvas_color);
  const themeStyle = useMemo(
    () => buildThemeCssVars(settings) as React.CSSProperties,
    [settings],
  );
  const tiltEnabled =
    settings.enable_3d && settings.animation_intensity !== "minimal";

  const availableTags = useMemo(() => {
    const set = new Set<string>();
    for (const c of certificates) {
      if (c.category) set.add(c.category);
      for (const t of c.tags) set.add(t);
    }
    return Array.from(set).slice(0, 12);
  }, [certificates]);

  const filteredCerts = useMemo(() => {
    return certificates.filter((c) => {
      if (certTab === "college" && c.institution_level !== "college") return false;
      if (certTab === "school" && c.institution_level !== "school") return false;
      if (certTab === "first_prize" && c.award_tier !== "first_prize") return false;
      if (
        activeTag !== "all" &&
        c.category !== activeTag &&
        !c.tags.includes(activeTag)
      ) {
        return false;
      }
      return true;
    });
  }, [certificates, certTab, activeTag]);

  const timelineGroups = useMemo(() => {
    const map = new Map<string, PublicCert[]>();
    const sorted = [...filteredCerts].sort((a, b) =>
      (b.issue_date || "0000").localeCompare(a.issue_date || "0000"),
    );
    for (const c of sorted) {
      const yr = c.issue_date ? c.issue_date.slice(0, 4) : "Undated";
      const list = map.get(yr) ?? [];
      list.push(c);
      map.set(yr, list);
    }
    return Array.from(map.entries());
  }, [filteredCerts]);

  const collegeFirstPrizes = useMemo(
    () =>
      filteredCerts.filter(
        (c) => c.award_tier === "first_prize" && c.institution_level === "college",
      ),
    [filteredCerts],
  );
  const schoolFirstPrizes = useMemo(
    () =>
      filteredCerts.filter(
        (c) => c.award_tier === "first_prize" && c.institution_level === "school",
      ),
    [filteredCerts],
  );
  const otherFirstPrizes = useMemo(
    () =>
      filteredCerts.filter(
        (c) => c.award_tier === "first_prize" && c.institution_level === "external",
      ),
    [filteredCerts],
  );

  // Full-page background style driven by published site_settings
  const bgStyle: React.CSSProperties =
    settings.background_mode === "gradient"
      ? {
          backgroundImage: `linear-gradient(${settings.gradient_angle}deg, ${settings.gradient_from}, ${settings.gradient_to})`,
        }
      : { backgroundColor: "var(--theme-canvas)" };

  return (
    <div
      style={{ ...themeStyle, ...bgStyle }}
      className="relative min-h-screen overflow-x-clip text-[var(--theme-ink)]"
    >
      {/* Uploaded Background Image / Poster Overlay Layer */}
      {settings.background_mode === "image" && settings.background_url && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0"
          style={{
            backgroundImage: `url(${settings.background_url})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            opacity: Math.max(0, Math.min(100, settings.background_opacity)) / 100,
            filter: `blur(${settings.background_blur}px)`,
            transform: "scale(1.04)",
          }}
        />
      )}

      {/* Subtle Full-page PCB Grid Mesh */}
      {settings.background_mode === "pcb_grid" && (
        <div
          aria-hidden="true"
          className="pcb-grid pointer-events-none fixed inset-0 z-0"
        />
      )}

      <div className="relative z-10">
        {/* Floating Liquid Glass Sticky Identity Bar (appears smoothly on scroll) */}
        <div
          aria-hidden={!isScrolled}
          className={`sticky-dock-transition fixed inset-x-0 top-3 z-40 px-3 sm:px-6 ${
            isScrolled
              ? "pointer-events-auto translate-y-0 opacity-100"
              : "pointer-events-none -translate-y-6 opacity-0"
          }`}
        >
          <div className="liquid-glass-strong mx-auto flex max-w-4xl items-center justify-between gap-3 rounded-2xl px-3.5 py-2">
            <a href="#top" className="flex min-w-0 items-center gap-2.5">
              {profile?.profile_file ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.profile_file.url}
                  alt={profile.full_name}
                  className="h-9 w-9 shrink-0 rounded-xl object-cover ring-1 ring-white/50"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={settings.public_logo_url}
                  alt="Portfolio logo"
                  className="h-9 w-9 shrink-0 rounded-xl object-cover ring-1 ring-white/50"
                />
              )}
              <div className="min-w-0 leading-tight">
                <p className="flex items-center gap-1.5 truncate text-xs font-bold text-[var(--theme-ink)] sm:text-sm">
                  <span className="signal-dot h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                  <span className="truncate">
                    {profile?.full_name || "S. Mayandi Karthik Rajan"}
                  </span>
                </p>
                <p className="truncate text-[10px] text-[var(--theme-ink-muted)] sm:text-[11px]">
                  {profile
                    ? `${profile.status_label} · ${profile.college}`
                    : "Diploma ECE Student · Lakshmi Ammal Polytechnic College, Kovilpatti"}
                </p>
              </div>
            </a>

            <div className="flex shrink-0 items-center gap-1.5">
              {resumes.length > 0 && (
                <a
                  href="#resumes"
                  className="hidden rounded-lg border border-[var(--theme-line)] bg-[var(--theme-surface)]/80 px-2.5 py-1.5 text-[11px] font-semibold text-[var(--theme-ink)] hover:border-[var(--theme-primary)] sm:inline-flex"
                >
                  Resumes
                </a>
              )}
              <a
                href="#contact"
                className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-semibold text-white shadow-xs transition hover:opacity-90"
                style={{ backgroundColor: "var(--theme-primary)" }}
              >
                <Mail className="h-3 w-3" />
                Contact
              </a>
            </div>
          </div>
        </div>

        {/* Header Navigation with Dual Public Brand Logo */}
        <header className="sticky top-0 z-30 border-b border-[var(--theme-line)] bg-[var(--theme-surface)]/88 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
            <a href="#top" className="flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={settings.public_logo_url}
                alt="Portfolio logo"
                className="h-9 w-9 rounded-xl object-cover shadow-xs ring-1 ring-[var(--theme-line)]"
              />
              <div className="leading-tight">
                <p className="text-sm font-bold tracking-tight text-[var(--theme-ink)]">
                  {profile?.full_name || "ECE Portfolio"}
                </p>
                <p
                  className="font-mono text-[10px] uppercase tracking-widest"
                  style={{ color: "var(--theme-primary)" }}
                >
                  {profile?.status_label || "Electronics & Comm."}
                </p>
              </div>
            </a>

            <nav className="hidden items-center gap-6 text-sm font-medium text-[var(--theme-ink-muted)] md:flex">
              {certificates.length > 0 && (
                <a href="#certificates" className="transition hover:text-[var(--theme-primary)]">
                  Certificates
                </a>
              )}
              {markSheets.length > 0 && (
                <a href="#mark-sheets" className="transition hover:text-[var(--theme-primary)]">
                  Mark Sheets
                </a>
              )}
              {hasPublishedPlacement && (
                <a href="#placement" className="transition hover:text-[var(--theme-primary)]">
                  Placement
                </a>
              )}
              {resumes.length > 0 && (
                <a href="#resumes" className="transition hover:text-[var(--theme-primary)]">
                  Resumes
                </a>
              )}
              <a href="#activity" className="transition hover:text-[var(--theme-primary)]">
                Activity
              </a>
              <a href="#contact" className="transition hover:text-[var(--theme-primary)]">
                Contact
              </a>
            </nav>

            <a
              href="#contact"
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:opacity-90"
              style={{ backgroundColor: "var(--theme-primary)" }}
            >
              <Mail className="h-3.5 w-3.5" />
              Contact
            </a>
          </div>
        </header>

        <main id="top">
          {/* Hero / About Section with Interactive 3D Hardware Showcase */}
          <section className="border-b border-[var(--theme-line)]">
            <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-18">
              {profile ? (
                <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_340px]">
                  <div className="space-y-6">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1"
                        style={{
                          backgroundColor: "var(--theme-primary-soft)",
                          color: "var(--theme-primary)",
                          borderColor: "var(--theme-primary-ring)",
                        }}
                      >
                        <GraduationCap className="h-3.5 w-3.5" />
                        {profile.status_label}
                      </span>
                      {profile.graduation_year && (
                        <span className="rounded-full bg-[var(--theme-surface-alt)] px-3 py-1 font-mono text-xs font-medium text-[var(--theme-ink-muted)]">
                          Class of {profile.graduation_year}
                        </span>
                      )}
                      {profile.location && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--theme-surface-alt)] px-3 py-1 text-xs font-medium text-[var(--theme-ink-muted)]">
                          <MapPin className="h-3 w-3" />
                          {profile.location}
                        </span>
                      )}
                    </div>

                    <div>
                      <h1 className="text-3xl font-bold tracking-tight text-[var(--theme-ink)] sm:text-5xl">
                        {profile.full_name}
                      </h1>
                      {profile.headline && (
                        <p
                          className="mt-3 text-lg font-medium"
                          style={{ color: "var(--theme-primary)" }}
                        >
                          {profile.headline}
                        </p>
                      )}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-[var(--theme-line)] bg-[var(--theme-surface)] p-3.5 shadow-xs">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--theme-ink-muted)]">
                          Department
                        </p>
                        <p className="mt-1 text-sm font-semibold text-[var(--theme-ink)]">
                          {profile.department}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[var(--theme-line)] bg-[var(--theme-surface)] p-3.5 shadow-xs">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--theme-ink-muted)]">
                          College / Institution
                        </p>
                        <p className="mt-1 text-sm font-semibold text-[var(--theme-ink)]">
                          {profile.college}
                        </p>
                      </div>
                    </div>

                    {profile.bio && (
                      <p className="max-w-2xl text-sm leading-relaxed text-[var(--theme-ink-muted)] sm:text-base">
                        {profile.bio}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      {profile.email && (
                        <a
                          href={`mailto:${profile.email}`}
                          className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
                          style={{ backgroundColor: "var(--theme-primary)" }}
                        >
                          <Mail className="h-4 w-4" />
                          {profile.email}
                        </a>
                      )}
                      {profile.phone && (
                        <a
                          href={`tel:${profile.phone.replace(/\s+/g, "")}`}
                          className="inline-flex items-center gap-2 rounded-lg border border-[var(--theme-line)] bg-[var(--theme-surface)] px-4 py-2.5 text-sm font-medium text-[var(--theme-ink)] shadow-xs transition hover:border-[var(--theme-primary)]"
                        >
                          <Phone className="h-4 w-4" style={{ color: "var(--theme-primary)" }} />
                          {profile.phone}
                        </a>
                      )}
                      {resumes.length > 0 && (
                        <a
                          href="#resumes"
                          className="inline-flex items-center gap-2 rounded-lg border border-[var(--theme-line)] bg-[var(--theme-surface)] px-4 py-2.5 text-sm font-medium text-[var(--theme-ink)] transition hover:border-[var(--theme-primary)]"
                        >
                          <Download className="h-4 w-4" style={{ color: "var(--theme-primary)" }} />
                          Resumes ({resumes.length})
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Right Column: Profile Portrait + Live 3D ECE Microcontroller */}
                  <div className="mx-auto flex w-full max-w-[320px] flex-col gap-4">
                    <div className="relative overflow-hidden rounded-3xl border border-[var(--theme-line)] bg-[var(--theme-surface)] p-2 shadow-xl shadow-slate-900/10">
                      {profile.profile_file ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={profile.profile_file.url}
                          alt={profile.full_name}
                          className="aspect-[4/4.3] w-full rounded-2xl object-cover"
                        />
                      ) : (
                        <div className="h-64 w-full rounded-2xl bg-[var(--theme-surface-alt)]">
                          <Hero3DScene
                            primaryColor={settings.primary_color}
                            accentColor={settings.accent_color}
                            intensity={settings.animation_intensity}
                            enabled={settings.enable_3d}
                          />
                        </div>
                      )}
                    </div>

                    {profile.profile_file && settings.enable_3d && (
                      <div className="h-44 overflow-hidden rounded-2xl border border-[var(--theme-line)] bg-[var(--theme-surface)]/80 shadow-sm backdrop-blur-xs">
                        <Hero3DScene
                          primaryColor={settings.primary_color}
                          accentColor={settings.accent_color}
                          intensity={settings.animation_intensity}
                          enabled={settings.enable_3d}
                        />
                      </div>
                    )}

                    <div className="flex items-center justify-center gap-2 font-mono text-[11px] text-[var(--theme-ink-muted)]">
                      <Shield className="h-3.5 w-3.5" style={{ color: "var(--theme-primary)" }} />
                      <span>Verified Published Profile</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_340px]">
                  <div className="space-y-4">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold ring-1"
                      style={{
                        backgroundColor: "var(--theme-primary-soft)",
                        color: "var(--theme-primary)",
                        borderColor: "var(--theme-primary-ring)",
                      }}
                    >
                      <GraduationCap className="h-3.5 w-3.5" />
                      Diploma ECE Student
                    </span>
                    <h1 className="text-3xl font-bold tracking-tight text-[var(--theme-ink)] sm:text-5xl">
                      Electronics &amp; Communication Engineering
                    </h1>
                    <p className="max-w-xl text-sm leading-relaxed text-[var(--theme-ink-muted)] sm:text-base">
                      Student portfolio showcasing verified credentials, academic records,
                      and live engineering activity. Full profile details appear here once published.
                    </p>
                    <div className="flex flex-wrap gap-3 pt-2">
                      <a
                        href="#activity"
                        className="inline-flex items-center gap-2 rounded-xl border border-[var(--theme-line)] bg-[var(--theme-surface)] px-5 py-2.5 text-sm font-medium text-[var(--theme-ink)] shadow-xs"
                      >
                        <Shield className="h-4 w-4" style={{ color: "var(--theme-primary)" }} />
                        Live Activity
                      </a>
                      <a
                        href="#contact"
                        className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-sm"
                        style={{ backgroundColor: "var(--theme-primary)" }}
                      >
                        <Mail className="h-4 w-4" />
                        Get in Touch
                      </a>
                    </div>
                  </div>
                  <div className="mx-auto h-72 w-full max-w-[320px] overflow-hidden rounded-3xl border border-[var(--theme-line)] bg-[var(--theme-surface)]/80 shadow-lg backdrop-blur-xs">
                    <Hero3DScene
                      primaryColor={settings.primary_color}
                      accentColor={settings.accent_color}
                      intensity={settings.animation_intensity}
                      enabled={settings.enable_3d}
                    />
                  </div>
                </div>
              )}

              {/* Signal trace divider */}
              <div className="mt-10 hidden overflow-hidden sm:block">
                <svg
                  viewBox="0 0 1200 18"
                  className="h-4 w-full opacity-30"
                  fill="none"
                  aria-hidden="true"
                  style={{ color: "var(--theme-primary)" }}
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
                Connect <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">DATABASE_URL</code> in{" "}
                <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">.env</code> or Render Environment to enable published content and admin login.
              </div>
            )}

            {/* Placement Status — STRICTLY hidden unless at least 1 placement is published */}
            {hasPublishedPlacement && (
              <RevealSection id="placement" className="scroll-mt-24">
                <div className="mb-5 flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                    <BriefcaseBusiness className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold tracking-tight text-[var(--theme-ink)]">
                      Placement Status
                    </h2>
                    <p className="text-xs text-[var(--theme-ink-muted)]">
                      Verified career placement details.
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  {placements.map((item) => (
                    <TiltCard key={item.id} enabled={tiltEnabled} maxTilt={4}>
                      <article className="rounded-2xl border border-emerald-300/70 bg-[var(--theme-surface)] p-6 shadow-sm">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                              Placed · {item.employment_type || "Full-Time"}
                            </span>
                            <h3 className="mt-3 text-xl font-bold text-[var(--theme-ink)]">
                              {item.company_name}
                            </h3>
                            <p
                              className="mt-0.5 text-sm font-semibold"
                              style={{ color: "var(--theme-primary)" }}
                            >
                              {item.role}
                            </p>
                          </div>
                          {item.package_lpa && (
                            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-right">
                              <p className="font-mono text-[10px] uppercase text-emerald-700">
                                Package
                              </p>
                              <p className="font-mono text-sm font-bold text-emerald-900">
                                {item.package_lpa}
                              </p>
                            </div>
                          )}
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-[var(--theme-ink-muted)]">
                          {item.location && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5" />
                              {item.location}
                            </span>
                          )}
                          {item.placement_date && (
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5" />
                              {item.placement_date}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1">
                            <Building2 className="h-3.5 w-3.5" />
                            Confirmed Offer
                          </span>
                        </div>

                        {item.status_note && (
                          <p className="mt-3 text-xs leading-relaxed text-[var(--theme-ink-muted)]">
                            {item.status_note}
                          </p>
                        )}
                      </article>
                    </TiltCard>
                  ))}
                </div>
              </RevealSection>
            )}

            {/* Certificates Section with Smart Grouping & Filtering */}
            {certificates.length > 0 && (
              <RevealSection id="certificates" className="scroll-mt-24">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="flex h-9 w-9 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: "var(--theme-primary-soft)",
                        color: "var(--theme-primary)",
                      }}
                    >
                      <Award className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold tracking-tight text-[var(--theme-ink)]">
                        Certificates &amp; Awards
                      </h2>
                      <p className="text-xs text-[var(--theme-ink-muted)]">
                        Grouped by timeline, School vs. College, First Prize honors, and category tags.
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-[var(--theme-surface-alt)] px-3 py-1 font-mono text-xs font-medium text-[var(--theme-ink-muted)]">
                    {filteredCerts.length} shown
                  </span>
                </div>

                {/* View Mode Tabs */}
                <div className="mb-4 flex flex-wrap gap-2">
                  {(
                    [
                      ["all", "All"],
                      ["timeline", "Timeline (Date-wise)"],
                      ["college", "College"],
                      ["school", "School"],
                      ["first_prize", "First Prize / Awards"],
                    ] as Array<[CertViewTab, string]>
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setCertTab(key)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                        certTab === key
                          ? "text-white shadow-xs"
                          : "border border-[var(--theme-line)] bg-[var(--theme-surface)] text-[var(--theme-ink-muted)] hover:border-[var(--theme-primary)]"
                      }`}
                      style={
                        certTab === key
                          ? { backgroundColor: "var(--theme-primary)" }
                          : undefined
                      }
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Category / Tag Filter Chips */}
                {availableTags.length > 0 && (
                  <div className="mb-6 flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setActiveTag("all")}
                      className={`rounded-md px-2.5 py-1 font-mono text-[11px] transition ${
                        activeTag === "all"
                          ? "bg-[var(--theme-accent-soft)] font-semibold text-[var(--theme-accent)]"
                          : "bg-[var(--theme-surface-alt)] text-[var(--theme-ink-muted)]"
                      }`}
                    >
                      All tags
                    </button>
                    {availableTags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setActiveTag(tag)}
                        className={`rounded-md px-2.5 py-1 font-mono text-[11px] transition ${
                          activeTag === tag
                            ? "bg-[var(--theme-accent-soft)] font-semibold text-[var(--theme-accent)]"
                            : "bg-[var(--theme-surface-alt)] text-[var(--theme-ink-muted)] hover:text-[var(--theme-ink)]"
                        }`}
                      >
                        #{tag}
                      </button>
                    ))}
                  </div>
                )}

                {filteredCerts.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[var(--theme-line)] bg-[var(--theme-surface)] p-8 text-center text-sm text-[var(--theme-ink-muted)]">
                    No certificates match the selected filter.
                  </div>
                ) : certTab === "timeline" ? (
                  <div className="space-y-8 border-l-2 border-[var(--theme-line)] pl-5">
                    {timelineGroups.map(([year, group]) => (
                      <div key={year} className="relative space-y-4">
                        <span
                          className="inline-block rounded-full px-3 py-1 font-mono text-xs font-bold text-white"
                          style={{ backgroundColor: "var(--theme-primary)" }}
                        >
                          {year}
                        </span>
                        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                          {group.map((cert) => (
                            <CertCard
                              key={cert.id}
                              cert={cert}
                              tiltEnabled={tiltEnabled}
                              onPreview={setPreviewDoc}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : certTab === "first_prize" ? (
                  <div className="space-y-8">
                    {collegeFirstPrizes.length > 0 && (
                      <div className="space-y-4">
                        <h3 className="flex items-center gap-2 text-base font-bold text-[var(--theme-ink)]">
                          <Trophy className="h-4.5 w-4.5 text-amber-600" />
                          College First Prize Honors
                        </h3>
                        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                          {collegeFirstPrizes.map((cert) => (
                            <CertCard
                              key={cert.id}
                              cert={cert}
                              tiltEnabled={tiltEnabled}
                              onPreview={setPreviewDoc}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                    {schoolFirstPrizes.length > 0 && (
                      <div className="space-y-4">
                        <h3 className="flex items-center gap-2 text-base font-bold text-[var(--theme-ink)]">
                          <Trophy className="h-4.5 w-4.5 text-amber-600" />
                          School First Prize Honors
                        </h3>
                        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                          {schoolFirstPrizes.map((cert) => (
                            <CertCard
                              key={cert.id}
                              cert={cert}
                              tiltEnabled={tiltEnabled}
                              onPreview={setPreviewDoc}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                    {otherFirstPrizes.length > 0 && (
                      <div className="space-y-4">
                        <h3 className="text-base font-bold text-[var(--theme-ink)]">
                          External / Competition First Prizes
                        </h3>
                        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                          {otherFirstPrizes.map((cert) => (
                            <CertCard
                              key={cert.id}
                              cert={cert}
                              tiltEnabled={tiltEnabled}
                              onPreview={setPreviewDoc}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredCerts.map((cert) => (
                      <CertCard
                        key={cert.id}
                        cert={cert}
                        tiltEnabled={tiltEnabled}
                        onPreview={setPreviewDoc}
                      />
                    ))}
                  </div>
                )}
              </RevealSection>
            )}

            {/* Mark Sheets Section with Auto-Calculated Totals & Expandable Subjects */}
            {markSheets.length > 0 && (
              <RevealSection id="mark-sheets" className="scroll-mt-24">
                <div className="mb-6 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="flex h-9 w-9 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: "var(--theme-primary-soft)",
                        color: "var(--theme-primary)",
                      }}
                    >
                      <FileCheck2 className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold tracking-tight text-[var(--theme-ink)]">
                        Academic Mark Sheets
                      </h2>
                      <p className="text-xs text-[var(--theme-ink-muted)]">
                        Semester-wise scores, GPA/CGPA, percentages, and subject breakdowns.
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-[var(--theme-surface-alt)] px-3 py-1 font-mono text-xs font-medium text-[var(--theme-ink-muted)]">
                    {markSheets.length} records
                  </span>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  {markSheets.map((sheet) => {
                    const isExpanded = expandedSheetId === sheet.id;
                    return (
                      <TiltCard key={sheet.id} enabled={tiltEnabled} maxTilt={3}>
                        <article className="flex h-full flex-col justify-between rounded-2xl border border-[var(--theme-line)] bg-[var(--theme-surface)] p-5 shadow-xs">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className="rounded-md px-2.5 py-0.5 font-mono text-[11px] font-semibold"
                                  style={{
                                    backgroundColor: "var(--theme-primary-soft)",
                                    color: "var(--theme-primary)",
                                  }}
                                >
                                  {sheet.semester}
                                </span>
                                <span className="rounded-md bg-[var(--theme-surface-alt)] px-2 py-0.5 text-[11px] text-[var(--theme-ink-muted)]">
                                  {institutionLabel(sheet.institution_level)}
                                </span>
                                {sheet.academic_year && (
                                  <span className="font-mono text-xs text-[var(--theme-ink-muted)]">
                                    {sheet.academic_year}
                                  </span>
                                )}
                              </div>
                              <h3 className="mt-2.5 text-base font-semibold text-[var(--theme-ink)]">
                                {sheet.title}
                              </h3>
                              {sheet.total_marks != null && sheet.max_total_marks != null && (
                                <p className="mt-1 font-mono text-xs text-[var(--theme-ink-muted)]">
                                  Total: {sheet.total_marks} / {sheet.max_total_marks}
                                </p>
                              )}
                              {sheet.remarks && (
                                <p className="mt-1 text-xs text-[var(--theme-ink-muted)]">
                                  {sheet.remarks}
                                </p>
                              )}
                            </div>

                            <div className="flex shrink-0 flex-col gap-1.5 text-right">
                              <div
                                className="rounded-lg px-3 py-1.5 ring-1"
                                style={{
                                  backgroundColor: "var(--theme-primary-soft)",
                                  borderColor: "var(--theme-primary-ring)",
                                }}
                              >
                                <span
                                  className="block font-mono text-[9px] font-semibold uppercase"
                                  style={{ color: "var(--theme-primary)" }}
                                >
                                  CGPA
                                </span>
                                <span className="font-mono text-sm font-bold text-[var(--theme-ink)]">
                                  {sheet.cgpa || sheet.sgpa || "—"}
                                </span>
                              </div>
                              {sheet.sgpa && (
                                <div className="rounded-lg bg-[var(--theme-surface-alt)] px-2.5 py-1 ring-1 ring-[var(--theme-line)]">
                                  <span className="block font-mono text-[9px] uppercase text-[var(--theme-ink-muted)]">
                                    SGPA
                                  </span>
                                  <span className="font-mono text-sm font-bold text-[var(--theme-ink)]">
                                    {sheet.sgpa}
                                  </span>
                                </div>
                              )}
                              {sheet.percentage && (
                                <div className="rounded-lg bg-[var(--theme-surface-alt)] px-2.5 py-1 ring-1 ring-[var(--theme-line)]">
                                  <span className="block font-mono text-[9px] uppercase text-[var(--theme-ink-muted)]">
                                    Score
                                  </span>
                                  <span
                                    className="font-mono text-xs font-semibold"
                                    style={{ color: "var(--theme-primary)" }}
                                  >
                                    {sheet.percentage}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>

                          {sheet.subjects.length > 0 && (
                            <div className="mt-3 border-t border-[var(--theme-line)] pt-2.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedSheetId(isExpanded ? null : sheet.id)
                                }
                                className="inline-flex items-center gap-1 text-xs font-semibold"
                                style={{ color: "var(--theme-primary)" }}
                              >
                                {isExpanded ? (
                                  <>
                                    Hide {sheet.subjects.length} subjects
                                    <ChevronUp className="h-3.5 w-3.5" />
                                  </>
                                ) : (
                                  <>
                                    View {sheet.subjects.length} subjects breakdown
                                    <ChevronDown className="h-3.5 w-3.5" />
                                  </>
                                )}
                              </button>
                              {isExpanded && (
                                <div className="mt-2 overflow-x-auto rounded-lg border border-[var(--theme-line)]">
                                  <table className="w-full text-left text-[11px]">
                                    <thead className="bg-[var(--theme-surface-alt)] font-mono uppercase text-[var(--theme-ink-muted)]">
                                      <tr>
                                        <th className="px-2.5 py-1.5">Subject</th>
                                        <th className="px-2 py-1.5 text-right">Marks</th>
                                        <th className="px-2 py-1.5 text-right">Grade</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[var(--theme-line)]">
                                      {sheet.subjects.map((sub, idx) => (
                                        <tr key={`${sub.code}-${idx}`}>
                                          <td className="px-2.5 py-1.5 text-[var(--theme-ink)]">
                                            {sub.code ? `${sub.code} · ` : ""}
                                            {sub.name}
                                          </td>
                                          <td className="px-2 py-1.5 text-right font-mono text-[var(--theme-ink-muted)]">
                                            {sub.marks_obtained != null && sub.max_marks != null
                                              ? `${sub.marks_obtained}/${sub.max_marks}`
                                              : "—"}
                                          </td>
                                          <td className="px-2 py-1.5 text-right font-mono font-semibold text-[var(--theme-ink)]">
                                            {sub.grade || sub.status || "—"}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </div>
                          )}

                          {sheet.file && (
                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--theme-line)] pt-3.5">
                              <span className="truncate font-mono text-[11px] text-[var(--theme-ink-muted)]">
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
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--theme-line)] bg-[var(--theme-surface)] px-3 py-1.5 text-xs font-medium text-[var(--theme-ink)] hover:border-[var(--theme-primary)]"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  View
                                </button>
                                <a
                                  href={sheet.file.download_url}
                                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                                  style={{ backgroundColor: "var(--theme-primary)" }}
                                >
                                  <Download className="h-3.5 w-3.5" />
                                  Download
                                </a>
                              </div>
                            </div>
                          )}
                        </article>
                      </TiltCard>
                    );
                  })}
                </div>
              </RevealSection>
            )}

            {/* Resumes Section */}
            {resumes.length > 0 && (
              <RevealSection id="resumes" className="scroll-mt-24">
                <div className="mb-6 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="flex h-9 w-9 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: "var(--theme-primary-soft)",
                        color: "var(--theme-primary)",
                      }}
                    >
                      <FileText className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold tracking-tight text-[var(--theme-ink)]">
                        Resumes &amp; CV Downloads
                      </h2>
                      <p className="text-xs text-[var(--theme-ink-muted)]">
                        Multiple tailored resume versions ready for download.
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-[var(--theme-surface-alt)] px-3 py-1 font-mono text-xs font-medium text-[var(--theme-ink-muted)]">
                    {resumes.length} {resumes.length === 1 ? "file" : "files"}
                  </span>
                </div>

                <div className="space-y-3">
                  {resumes.map((resume) => (
                    <article
                      key={resume.id}
                      className="flex flex-col gap-4 rounded-2xl border border-[var(--theme-line)] bg-[var(--theme-surface)] p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between"
                      style={
                        resume.is_primary
                          ? { borderColor: "var(--theme-primary)" }
                          : undefined
                      }
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold text-[var(--theme-ink)]">
                            {resume.title}
                          </h3>
                          <span className="rounded bg-[var(--theme-surface-alt)] px-2 py-0.5 font-mono text-[11px] text-[var(--theme-ink-muted)]">
                            {resume.version_label}
                          </span>
                          {resume.is_primary && (
                            <span
                              className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                              style={{
                                backgroundColor: "var(--theme-primary-soft)",
                                color: "var(--theme-primary)",
                              }}
                            >
                              Primary
                            </span>
                          )}
                        </div>
                        {resume.summary && (
                          <p className="mt-1 text-xs text-[var(--theme-ink-muted)]">
                            {resume.summary}
                          </p>
                        )}
                        {resume.file && (
                          <p className="mt-1.5 font-mono text-[11px] text-[var(--theme-ink-muted)]">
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
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--theme-line)] px-3.5 py-2 text-xs font-medium text-[var(--theme-ink)] hover:border-[var(--theme-primary)]"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Preview
                            </button>
                          )}
                          <a
                            href={resume.file.download_url}
                            className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
                            style={{ backgroundColor: "var(--theme-primary)" }}
                          >
                            <Download className="h-3.5 w-3.5" />
                            Download
                          </a>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              </RevealSection>
            )}

            {/* Live GitHub & LinkedIn Integrations */}
            <RevealSection>
              <LiveIntegrationsBar
                initialGitHub={github}
                initialLinkedIn={linkedin}
              />
            </RevealSection>

            {/* Contact Section */}
            <RevealSection id="contact" className="scroll-mt-24">
              <div className="grid gap-8 lg:grid-cols-[1fr_1.35fr]">
                <div className="space-y-4">
                  <p
                    className="font-mono text-xs font-semibold uppercase tracking-widest"
                    style={{ color: "var(--theme-primary)" }}
                  >
                    Contact &amp; Opportunities
                  </p>
                  <h2 className="text-2xl font-bold tracking-tight text-[var(--theme-ink)]">
                    Get in Touch
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--theme-ink-muted)]">
                    Reach out for electronics internships, PCB &amp; embedded systems
                    collaborations, academic references, or placement interviews.
                  </p>

                  {profile && (profile.email || profile.phone || profile.college) && (
                    <div className="space-y-2.5 pt-2 text-sm text-[var(--theme-ink)]">
                      {profile.email && (
                        <div className="flex items-center gap-2.5">
                          <Mail className="h-4 w-4" style={{ color: "var(--theme-primary)" }} />
                          <span>{profile.email}</span>
                        </div>
                      )}
                      {profile.phone && (
                        <div className="flex items-center gap-2.5">
                          <Phone className="h-4 w-4" style={{ color: "var(--theme-primary)" }} />
                          <span>{profile.phone}</span>
                        </div>
                      )}
                      {profile.college && (
                        <div className="flex items-center gap-2.5">
                          <GraduationCap className="h-4 w-4" style={{ color: "var(--theme-primary)" }} />
                          <span>{profile.college}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className={darkTheme ? "text-slate-900" : ""}>
                  <ContactForm />
                </div>
              </div>
            </RevealSection>
          </div>
        </main>

        {/* Footer with Dual Public Brand Logo & Subtle Admin Entry */}
        <footer className="border-t border-[var(--theme-line)] bg-[var(--theme-surface)]/90">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-[var(--theme-ink-muted)] sm:flex-row sm:px-6">
            <div className="flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={settings.public_logo_url}
                alt="Portfolio logo"
                className="h-6 w-6 rounded-md object-cover"
              />
              <p>
                © {new Date().getFullYear()}{" "}
                {profile?.full_name || "ECE Student Portfolio"} · Powered by Next.js,
                PostgreSQL &amp; Docker
              </p>
            </div>
            <div className="flex items-center gap-4">
              <CookiePreferencesTrigger />
              <Link href="/admin" className="transition hover:text-[var(--theme-primary)]">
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
    </div>
  );
}
