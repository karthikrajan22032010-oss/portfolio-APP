"use client";

import { useEffect } from "react";
import { Download, ExternalLink, X } from "lucide-react";
import type { FileMeta } from "@/lib/types";
import { formatBytes } from "@/lib/types";

interface DocumentModalProps {
  title: string;
  subtitle?: string;
  file: FileMeta;
  onClose: () => void;
}

export function DocumentModal({
  title,
  subtitle,
  file,
  onClose,
}: DocumentModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const isImage = file.mime_type.startsWith("image/");
  const isPdf = file.mime_type === "application/pdf";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-slate-900">
              {title}
            </h3>
            <p className="mt-0.5 truncate font-mono text-xs text-slate-500">
              {subtitle ? `${subtitle} · ` : ""}
              {file.original_name} ({formatBytes(file.byte_size)})
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <a
              href={file.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open
            </a>
            <a
              href={file.download_url}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-800"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex min-h-[380px] flex-1 items-center justify-center overflow-auto bg-slate-100 p-4">
          {isImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={file.url}
              alt={title}
              className="max-h-[72vh] w-auto rounded-lg bg-white object-contain shadow-md"
            />
          ) : isPdf ? (
            <iframe
              src={file.url}
              title={title}
              className="h-[72vh] w-full rounded-lg border border-slate-200 bg-white"
            />
          ) : (
            <div className="max-w-sm rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
              <p className="text-sm font-medium text-slate-900">
                Inline preview is unavailable for this document format.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Download the file to inspect it securely on your device.
              </p>
              <a
                href={file.download_url}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
              >
                <Download className="h-4 w-4" />
                Download {file.original_name}
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
