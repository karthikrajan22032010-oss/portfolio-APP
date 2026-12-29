import type {
  BackgroundMode,
  PublishedSiteSettings,
  SiteSettingsData,
} from "@/lib/types";

export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  primary_color: string;
  accent_color: string;
  canvas_color: string;
  surface_color: string;
  text_color: string;
  muted_text_color: string;
  background_mode: BackgroundMode;
  gradient_from: string;
  gradient_to: string;
  gradient_angle: number;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "liquid-glass",
    name: "Liquid Glass",
    description: "Frosted translucent glass surfaces with specular edges & soft cyan/teal refraction.",
    primary_color: "#0284c7",
    accent_color: "#0f766e",
    canvas_color: "#eef6fb",
    surface_color: "#ffffff",
    text_color: "#0f172a",
    muted_text_color: "#475569",
    background_mode: "gradient",
    gradient_from: "#e0f2fe",
    gradient_to: "#f0fdfa",
    gradient_angle: 135,
  },
  {
    id: "oscilloscope-lab",
    name: "Oscilloscope Lab",
    description: "Clean paper canvas with deep teal traces and copper accents.",
    primary_color: "#0f766e",
    accent_color: "#b45309",
    canvas_color: "#f8faf9",
    surface_color: "#ffffff",
    text_color: "#0f172a",
    muted_text_color: "#475569",
    background_mode: "pcb_grid",
    gradient_from: "#f0fdfa",
    gradient_to: "#f8fafc",
    gradient_angle: 135,
  },
  {
    id: "copper-pcb-slate",
    name: "Copper PCB Slate",
    description: "High-contrast dark solder-mask slate with emerald & copper highlights.",
    primary_color: "#10b981",
    accent_color: "#f59e0b",
    canvas_color: "#0b1120",
    surface_color: "#111827",
    text_color: "#f1f5f9",
    muted_text_color: "#94a3b8",
    background_mode: "pcb_grid",
    gradient_from: "#0b1120",
    gradient_to: "#112233",
    gradient_angle: 145,
  },
  {
    id: "silicon-blueprint",
    name: "Silicon Blueprint",
    description: "Crisp drafting blueprint sky with precision royal blue accents.",
    primary_color: "#1d4ed8",
    accent_color: "#0284c7",
    canvas_color: "#f0f7ff",
    surface_color: "#ffffff",
    text_color: "#0f172a",
    muted_text_color: "#334155",
    background_mode: "gradient",
    gradient_from: "#e0f2fe",
    gradient_to: "#f8fafc",
    gradient_angle: 135,
  },
  {
    id: "warm-ceramic",
    name: "Warm Ceramic",
    description: "Editorial warm alabaster with burnt sienna and olive hardware cues.",
    primary_color: "#c2410c",
    accent_color: "#3f6212",
    canvas_color: "#faf7f2",
    surface_color: "#ffffff",
    text_color: "#1c1917",
    muted_text_color: "#57534e",
    background_mode: "solid",
    gradient_from: "#fef3c7",
    gradient_to: "#faf7f2",
    gradient_angle: 135,
  },
  {
    id: "signal-violet",
    name: "Signal Violet",
    description: "Modern RF-inspired palette with crisp indigo and violet energy.",
    primary_color: "#4f46e5",
    accent_color: "#7c3aed",
    canvas_color: "#f8f7ff",
    surface_color: "#ffffff",
    text_color: "#0f172a",
    muted_text_color: "#475569",
    background_mode: "gradient",
    gradient_from: "#eef2ff",
    gradient_to: "#faf5ff",
    gradient_angle: 135,
  },
];

export const DEFAULT_SITE_SETTINGS: SiteSettingsData = {
  public_logo_file_id: null,
  admin_logo_file_id: null,
  theme_preset: "oscilloscope-lab",
  primary_color: "#0f766e",
  accent_color: "#b45309",
  canvas_color: "#f8faf9",
  surface_color: "#ffffff",
  text_color: "#0f172a",
  muted_text_color: "#475569",
  background_mode: "pcb_grid",
  gradient_from: "#f0fdfa",
  gradient_to: "#f8fafc",
  gradient_angle: 135,
  background_file_id: null,
  background_opacity: 25,
  background_blur: 4,
  enable_3d: true,
  animation_intensity: "balanced",
};

export const DEFAULT_PUBLISHED_SETTINGS: PublishedSiteSettings = {
  ...DEFAULT_SITE_SETTINGS,
  public_logo_url: "/branding/public-logo.svg",
  admin_logo_url: "/branding/admin-logo.svg",
  background_url: null,
  published_at: null,
};

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace("#", "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

export function isDarkHex(hex: string): boolean {
  const rgb = hexToRgb(hex);
  if (!rgb) return false;
  const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  return luminance < 0.45;
}

export function hexWithAlpha(hex: string, alpha: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return `rgba(15, 118, 110, ${alpha})`;
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

export function buildThemeCssVars(
  settings: Pick<
    SiteSettingsData,
    | "primary_color"
    | "accent_color"
    | "canvas_color"
    | "surface_color"
    | "text_color"
    | "muted_text_color"
    | "gradient_from"
    | "gradient_to"
    | "gradient_angle"
  >,
): Record<string, string> {
  const dark = isDarkHex(settings.canvas_color);
  return {
    "--theme-primary": settings.primary_color,
    "--theme-primary-soft": hexWithAlpha(settings.primary_color, dark ? 0.18 : 0.1),
    "--theme-primary-ring": hexWithAlpha(settings.primary_color, dark ? 0.45 : 0.28),
    "--theme-accent": settings.accent_color,
    "--theme-accent-soft": hexWithAlpha(settings.accent_color, dark ? 0.2 : 0.12),
    "--theme-canvas": settings.canvas_color,
    "--theme-surface": settings.surface_color,
    "--theme-surface-alt": dark ? "rgba(30, 41, 59, 0.7)" : "rgba(241, 245, 249, 0.78)",
    "--theme-ink": settings.text_color,
    "--theme-ink-muted": settings.muted_text_color,
    "--theme-line": dark ? "rgba(148, 163, 184, 0.22)" : "#e2e8f0",
    "--theme-grid-line": hexWithAlpha(settings.primary_color, dark ? 0.12 : 0.065),
    "--theme-grad-from": settings.gradient_from,
    "--theme-grad-to": settings.gradient_to,
    "--theme-grad-angle": `${settings.gradient_angle}deg`,
  };
}
