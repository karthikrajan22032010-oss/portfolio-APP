"use client";

import { useEffect, useState } from "react";
import { Cookie, ShieldCheck, SlidersHorizontal, X } from "lucide-react";

interface ConsentState {
  essential: true;
  analytics: boolean;
  externalEmbeds: boolean;
  updatedAt: string;
}

const STORAGE_KEY = "ece_cookie_consent_v1";
const COOKIE_NAME = "ece_cookie_consent";

function persistConsent(state: ConsentState) {
  const serialized = JSON.stringify(state);
  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // ignore storage errors in strict privacy modes
  }
  const value = encodeURIComponent(
    `essential=1&analytics=${state.analytics ? 1 : 0}&embeds=${state.externalEmbeds ? 1 : 0}`,
  );
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${COOKIE_NAME}=${value}; Path=/; Max-Age=${60 * 60 * 24 * 180}; SameSite=Lax${secure}`;
}

export function CookieConsent() {
  const [visible, setVisible] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [externalEmbeds, setExternalEmbeds] = useState(true);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (!saved) {
        setVisible(true);
      } else {
        const parsed = JSON.parse(saved) as ConsentState;
        setAnalytics(Boolean(parsed.analytics));
        setExternalEmbeds(Boolean(parsed.externalEmbeds));
      }
    } catch {
      setVisible(true);
    }

    const openHandler = () => {
      setShowPreferences(true);
      setVisible(true);
    };
    window.addEventListener("open-cookie-preferences", openHandler);
    return () => window.removeEventListener("open-cookie-preferences", openHandler);
  }, []);

  const acceptAll = () => {
    persistConsent({
      essential: true,
      analytics: true,
      externalEmbeds: true,
      updatedAt: new Date().toISOString(),
    });
    setAnalytics(true);
    setExternalEmbeds(true);
    setShowPreferences(false);
    setVisible(false);
  };

  const acceptEssentialOnly = () => {
    persistConsent({
      essential: true,
      analytics: false,
      externalEmbeds: false,
      updatedAt: new Date().toISOString(),
    });
    setAnalytics(false);
    setExternalEmbeds(false);
    setShowPreferences(false);
    setVisible(false);
  };

  const saveCustom = () => {
    persistConsent({
      essential: true,
      analytics,
      externalEmbeds,
      updatedAt: new Date().toISOString(),
    });
    setShowPreferences(false);
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Cookie consent"
      aria-live="polite"
      className="fixed inset-x-0 bottom-0 z-50 p-3 sm:p-5"
    >
      <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-2xl shadow-slate-900/10 backdrop-blur-md">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Cookie className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Cookie &amp; Privacy Notice
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                This portfolio uses strictly necessary cookies for secure admin
                sessions and remembers your privacy preference. Optional cookies
                control non-essential analytics and live integration refreshes.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setVisible(false)}
            aria-label="Dismiss cookie banner temporarily"
            className="hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 md:inline-flex"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {showPreferences && (
          <div className="mt-4 grid gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-4 sm:grid-cols-3">
            <div className="flex items-start justify-between gap-3 rounded-lg bg-white p-3 ring-1 ring-slate-200/80">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <ShieldCheck className="h-3.5 w-3.5 text-teal-600" />
                  Essential
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Auth session &amp; CSRF security. Always active.
                </p>
              </div>
              <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700">
                ON
              </span>
            </div>

            <label className="flex cursor-pointer items-start justify-between gap-3 rounded-lg bg-white p-3 ring-1 ring-slate-200/80">
              <div>
                <p className="text-xs font-semibold text-slate-900">
                  Live Integrations
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  GitHub &amp; LinkedIn public status widgets.
                </p>
              </div>
              <input
                type="checkbox"
                checked={externalEmbeds}
                onChange={(e) => setExternalEmbeds(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
              />
            </label>

            <label className="flex cursor-pointer items-start justify-between gap-3 rounded-lg bg-white p-3 ring-1 ring-slate-200/80">
              <div>
                <p className="text-xs font-semibold text-slate-900">Analytics</p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Optional aggregate traffic insights.
                </p>
              </div>
              <input
                type="checkbox"
                checked={analytics}
                onChange={(e) => setAnalytics(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
              />
            </label>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setShowPreferences((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {showPreferences ? "Hide Options" : "Manage"}
          </button>

          <button
            type="button"
            onClick={acceptEssentialOnly}
            className="rounded-lg border border-slate-200 bg-slate-100 px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-200"
          >
            Essential Only
          </button>

          {showPreferences ? (
            <button
              type="button"
              onClick={saveCustom}
              className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-teal-800"
            >
              Save Preferences
            </button>
          ) : (
            <button
              type="button"
              onClick={acceptAll}
              className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-800"
            >
              Accept Cookies
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function CookiePreferencesTrigger() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event("open-cookie-preferences"))}
      className="text-xs text-slate-500 underline-offset-2 transition hover:text-teal-700 hover:underline"
    >
      Cookie Preferences
    </button>
  );
}
