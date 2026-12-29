"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  EyeOff,
  Palette,
  Rocket,
  RotateCcw,
  Save,
  Sparkles,
} from "lucide-react";
import { AutoSaveIndicator } from "@/components/admin/AutoSaveIndicator";
import { FileUploader } from "@/components/admin/FileUploader";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { useAutoSave } from "@/hooks/useAutoSave";
import {
  DEFAULT_SITE_SETTINGS,
  THEME_PRESETS,
  type ThemePreset,
} from "@/lib/themes";
import type {
  AnimationIntensity,
  BackgroundMode,
  FileMeta,
  SiteSettingsRecord,
} from "@/lib/types";
import { getPublishState } from "@/lib/types";

export function AppearanceStudio() {
  const [record, setRecord] = useState<SiteSettingsRecord | null>(null);
  const [form, setForm] = useState({ ...DEFAULT_SITE_SETTINGS });
  const [publicLogoFile, setPublicLogoFile] = useState<FileMeta | null>(null);
  const [adminLogoFile, setAdminLogoFile] = useState<FileMeta | null>(null);
  const [bgFile, setBgFile] = useState<FileMeta | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(
    null,
  );

  const hydrate = (s: SiteSettingsRecord) => {
    setRecord(s);
    setForm({
      public_logo_file_id: s.public_logo_file_id,
      admin_logo_file_id: s.admin_logo_file_id,
      theme_preset: s.theme_preset,
      primary_color: s.primary_color,
      accent_color: s.accent_color,
      canvas_color: s.canvas_color,
      surface_color: s.surface_color,
      text_color: s.text_color,
      muted_text_color: s.muted_text_color,
      background_mode: s.background_mode,
      gradient_from: s.gradient_from,
      gradient_to: s.gradient_to,
      gradient_angle: s.gradient_angle,
      background_file_id: s.background_file_id,
      background_opacity: s.background_opacity,
      background_blur: s.background_blur,
      enable_3d: s.enable_3d,
      animation_intensity: s.animation_intensity,
    });
    setPublicLogoFile(s.public_logo_file ?? null);
    setAdminLogoFile(s.admin_logo_file ?? null);
    setBgFile(s.background_file ?? null);
  };

  useEffect(() => {
    fetch("/api/admin/settings", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: { settings?: SiteSettingsRecord }) => {
        if (data.settings) hydrate(data.settings);
      })
      .catch(() =>
        setNotice({ type: "err", text: "Unable to load brand & theme settings." }),
      );
  }, []);

  const applyPreset = (preset: ThemePreset) => {
    setForm((prev) => ({
      ...prev,
      theme_preset: preset.id,
      primary_color: preset.primary_color,
      accent_color: preset.accent_color,
      canvas_color: preset.canvas_color,
      surface_color: preset.surface_color,
      text_color: preset.text_color,
      muted_text_color: preset.muted_text_color,
      background_mode: preset.background_mode,
      gradient_from: preset.gradient_from,
      gradient_to: preset.gradient_to,
      gradient_angle: preset.gradient_angle,
    }));
  };

  const autoSaveFn = useCallback(async (payload: typeof form) => {
    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { settings?: SiteSettingsRecord };
    if (data.settings) setRecord(data.settings);
    return true;
  }, []);

  const autoSave = useAutoSave({
    data: form,
    enabled: Boolean(record) && !busy,
    debounceMs: 1200,
    onSave: autoSaveFn,
  });

  const saveDraft = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as {
        settings?: SiteSettingsRecord;
        error?: string;
      };
      if (!res.ok || !data.settings) {
        setNotice({ type: "err", text: data.error || "Failed to save draft." });
        return;
      }
      hydrate(data.settings);
      autoSave.markClean(form);
      setNotice({
        type: "ok",
        text: "Theme & logos saved as Draft. Public site keeps previous look until you click Publish.",
      });
    } finally {
      setBusy(false);
    }
  };

  const runAction = async (action: "publish" | "unpublish" | "discard") => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = (await res.json()) as {
        settings?: SiteSettingsRecord;
        error?: string;
      };
      if (!res.ok || !data.settings) {
        setNotice({ type: "err", text: data.error || "Action failed." });
        return;
      }
      hydrate(data.settings);
      autoSave.markClean(form);
      setNotice({
        type: "ok",
        text:
          action === "publish"
            ? "Brand logos, theme, background & 3D settings are now LIVE!"
            : action === "unpublish"
              ? "Reverted live site to built-in default logos and theme."
              : "Draft edits discarded; restored to published snapshot.",
      });
    } finally {
      setBusy(false);
    }
  };

  if (!record) {
    return <div className="h-96 animate-pulse rounded-2xl bg-slate-200/70" />;
  }

  const state = getPublishState(record);
  const previewPublicLogo = publicLogoFile?.url || "/branding/public-logo.svg";
  const previewAdminLogo = adminLogoFile?.url || "/branding/admin-logo.svg";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Brand Logos, Theme &amp; Background Studio
            </h1>
            <StatusBadge state={state} />
            <AutoSaveIndicator
              status={autoSave.status}
              lastSavedAt={autoSave.lastSavedAt}
            />
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Upload dual brand logos, tune theme colors, choose full-page backgrounds, and control 3D animations. Draft changes apply publicly only on Publish.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {record.is_published && record.has_unpublished_changes && (
            <button
              type="button"
              disabled={busy}
              onClick={() => runAction("discard")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Discard Draft
            </button>
          )}
          {record.is_published && (
            <button
              type="button"
              disabled={busy}
              onClick={() => runAction("unpublish")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
            >
              <EyeOff className="h-3.5 w-3.5" />
              Reset Live
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => runAction("publish")}
            className={`inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60 ${
              state !== "published" ? "ring-2 ring-emerald-400 ring-offset-2" : ""
            }`}
          >
            <Rocket className="h-3.5 w-3.5" />
            {state === "published" ? "Published" : "Publish Theme & Logos"}
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            notice.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Live Draft Preview Pane */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
        <div className="border-b border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600">
          Live Draft Preview (Not public until published)
        </div>
        <div
          className="relative p-6"
          style={
            form.background_mode === "gradient"
              ? {
                  backgroundImage: `linear-gradient(${form.gradient_angle}deg, ${form.gradient_from}, ${form.gradient_to})`,
                }
              : { backgroundColor: form.canvas_color }
          }
        >
          {form.background_mode === "image" && bgFile && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage: `url(${bgFile.url})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
                opacity: form.background_opacity / 100,
                filter: `blur(${form.background_blur}px)`,
              }}
            />
          )}
          <div className="relative z-10 grid gap-4 md:grid-cols-2">
            {/* Public Header Preview */}
            <div
              className="rounded-xl border p-4 shadow-xs"
              style={{
                backgroundColor: form.surface_color,
                borderColor: "rgba(148,163,184,0.3)",
                color: form.text_color,
              }}
            >
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewPublicLogo}
                  alt="Public logo preview"
                  className="h-10 w-10 rounded-xl object-cover ring-1 ring-black/10"
                />
                <div>
                  <p className="text-sm font-bold">Public Portfolio Header</p>
                  <p className="text-xs" style={{ color: form.muted_text_color }}>
                    Navbar · Favicon · Footer · OpenGraph Card
                  </p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <span
                  className="rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
                  style={{ backgroundColor: form.primary_color }}
                >
                  Primary Button
                </span>
                <span
                  className="rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
                  style={{ backgroundColor: form.accent_color }}
                >
                  Accent Badge
                </span>
              </div>
            </div>

            {/* Admin Portal Preview */}
            <div className="rounded-xl border border-slate-700 bg-slate-900 p-4 text-white shadow-xs">
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewAdminLogo}
                  alt="Admin logo preview"
                  className="h-10 w-10 rounded-xl object-cover ring-1 ring-white/20"
                />
                <div>
                  <p className="text-sm font-bold">Admin Control Plane</p>
                  <p className="text-xs text-slate-400">
                    Sidebar Header · Admin Login Emblem
                  </p>
                </div>
              </div>
              <p className="mt-4 font-mono text-[11px] text-amber-300">
                3D Hero: {form.enable_3d ? `Enabled (${form.animation_intensity})` : "Disabled (static fallback)"}
              </p>
            </div>
          </div>
        </div>
      </div>

      <form
        onSubmit={saveDraft}
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        {/* 1. Dual Brand Logos */}
        <div className="space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            1. Dual Brand Logos
          </h2>
          <div className="grid gap-5 md:grid-cols-2">
            <FileUploader
              category="public_logo"
              label="Public Portfolio Logo"
              accept="image/png,image/jpeg,image/webp"
              hint="PNG, JPG, or WebP square emblem. Used in navbar, favicon & OG card (default SVG built-in)."
              currentFile={publicLogoFile}
              onUploaded={(f) => {
                setPublicLogoFile(f);
                setForm((prev) => ({ ...prev, public_logo_file_id: f.id }));
              }}
              onClear={() => {
                setPublicLogoFile(null);
                setForm((prev) => ({ ...prev, public_logo_file_id: null }));
              }}
            />
            <FileUploader
              category="admin_logo"
              label="Admin Portal Logo"
              accept="image/png,image/jpeg,image/webp"
              hint="Distinct PNG, JPG, or WebP emblem for admin header & login screen (default shield-lock SVG built-in)."
              currentFile={adminLogoFile}
              onUploaded={(f) => {
                setAdminLogoFile(f);
                setForm((prev) => ({ ...prev, admin_logo_file_id: f.id }));
              }}
              onClear={() => {
                setAdminLogoFile(null);
                setForm((prev) => ({ ...prev, admin_logo_file_id: null }));
              }}
            />
          </div>
        </div>

        {/* 2. Preset Themes */}
        <div className="space-y-3 border-t border-slate-100 pt-5">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Palette className="h-4.5 w-4.5 text-teal-700" />
            2. Theme Presets
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {THEME_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`rounded-xl border p-3.5 text-left transition ${
                  form.theme_preset === preset.id
                    ? "border-teal-600 bg-teal-50/50 ring-2 ring-teal-500/20"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="h-4 w-4 rounded-full ring-1 ring-black/10"
                    style={{ backgroundColor: preset.primary_color }}
                  />
                  <span
                    className="h-4 w-4 rounded-full ring-1 ring-black/10"
                    style={{ backgroundColor: preset.accent_color }}
                  />
                  <span
                    className="h-4 w-4 rounded-full ring-1 ring-black/15"
                    style={{ backgroundColor: preset.canvas_color }}
                  />
                  <span className="ml-1 text-xs font-bold text-slate-900">
                    {preset.name}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  {preset.description}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* 3. Custom Color Tokens */}
        <div className="space-y-3 border-t border-slate-100 pt-5">
          <h2 className="text-base font-semibold text-slate-900">
            3. Custom Color Tokens
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {(
              [
                ["primary_color", "Primary Color"],
                ["accent_color", "Accent Color"],
                ["canvas_color", "Canvas Background"],
                ["surface_color", "Card Surface"],
                ["text_color", "Primary Text"],
                ["muted_text_color", "Muted Text"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">
                  {label}
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form[key]}
                    onChange={(e) =>
                      setForm({ ...form, [key]: e.target.value, theme_preset: "custom" })
                    }
                    className="h-9 w-12 cursor-pointer rounded border border-slate-200"
                  />
                  <input
                    type="text"
                    value={form[key]}
                    onChange={(e) =>
                      setForm({ ...form, [key]: e.target.value, theme_preset: "custom" })
                    }
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs outline-none focus:border-teal-600"
                  />
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* 4. Full-Page Background Engine */}
        <div className="space-y-4 border-t border-slate-100 pt-5">
          <h2 className="text-base font-semibold text-slate-900">
            4. Full-Page Background Mode
          </h2>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["pcb_grid", "Subtle PCB Mesh Grid"],
                ["solid", "Solid Color"],
                ["gradient", "Gradient"],
                ["image", "Uploaded Image / Poster"],
              ] as Array<[BackgroundMode, string]>
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setForm({ ...form, background_mode: mode })}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  form.background_mode === mode
                    ? "bg-teal-700 text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {form.background_mode === "gradient" && (
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700">From</span>
                <input
                  type="color"
                  value={form.gradient_from}
                  onChange={(e) => setForm({ ...form, gradient_from: e.target.value })}
                  className="h-9 w-full cursor-pointer rounded border border-slate-200"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700">To</span>
                <input
                  type="color"
                  value={form.gradient_to}
                  onChange={(e) => setForm({ ...form, gradient_to: e.target.value })}
                  className="h-9 w-full cursor-pointer rounded border border-slate-200"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700">
                  Angle ({form.gradient_angle}°)
                </span>
                <input
                  type="range"
                  min={0}
                  max={360}
                  value={form.gradient_angle}
                  onChange={(e) =>
                    setForm({ ...form, gradient_angle: Number(e.target.value) })
                  }
                  className="mt-2 w-full accent-teal-700"
                />
              </label>
            </div>
          )}

          {form.background_mode === "image" && (
            <div className="space-y-4">
              <FileUploader
                category="background"
                label="Background Image / Video Poster"
                accept="image/png,image/jpeg,image/webp"
                hint="PNG, JPG, or WebP (max 10 MB). Stored in PostgreSQL; stays private until Published."
                currentFile={bgFile}
                onUploaded={(f) => {
                  setBgFile(f);
                  setForm((prev) => ({ ...prev, background_file_id: f.id }));
                }}
                onClear={() => {
                  setBgFile(null);
                  setForm((prev) => ({ ...prev, background_file_id: null }));
                }}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">
                    Opacity: {form.background_opacity}%
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={form.background_opacity}
                    onChange={(e) =>
                      setForm({ ...form, background_opacity: Number(e.target.value) })
                    }
                    className="w-full accent-teal-700"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">
                    Blur: {form.background_blur}px
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={24}
                    value={form.background_blur}
                    onChange={(e) =>
                      setForm({ ...form, background_blur: Number(e.target.value) })
                    }
                    className="w-full accent-teal-700"
                  />
                </label>
              </div>
            </div>
          )}
        </div>

        {/* 5. 3D Portfolio Animation Controls */}
        <div className="space-y-3 border-t border-slate-100 pt-5">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Sparkles className="h-4.5 w-4.5 text-teal-700" />
            5. 3D Hardware Animations
          </h2>
          <div className="flex flex-wrap items-center gap-5">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={form.enable_3d}
                onChange={(e) => setForm({ ...form, enable_3d: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-teal-700"
              />
              Enable interactive Three.js 3D hero &amp; card tilt
            </label>
            <select
              value={form.animation_intensity}
              onChange={(e) =>
                setForm({
                  ...form,
                  animation_intensity: e.target.value as AnimationIntensity,
                })
              }
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium outline-none focus:border-teal-600"
            >
              <option value="balanced">Balanced (Recommended)</option>
              <option value="subtle">Subtle Motion</option>
              <option value="minimal">Minimal (No Card Tilt)</option>
            </select>
          </div>
          <p className="text-[11px] text-slate-500">
            Automatically pauses when off-screen or tab is hidden, scales DPR for mobile GPUs, and honors OS reduced-motion preferences.
          </p>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-800 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {busy ? "Saving..." : "Save as Draft"}
          </button>
        </div>
      </form>
    </div>
  );
}
