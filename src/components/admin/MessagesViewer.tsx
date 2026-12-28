"use client";

import { useEffect, useState } from "react";
import { Mail, Trash2 } from "lucide-react";
import type { ContactMessageRecord } from "@/lib/types";

export function MessagesViewer() {
  const [items, setItems] = useState<ContactMessageRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/messages", { cache: "no-store" });
      const data = (await res.json()) as { items?: ContactMessageRecord[] };
      setItems(data.items ?? []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const remove = async (id: string) => {
    if (!window.confirm("Delete this contact inquiry?")) return;
    const res = await fetch(`/api/admin/messages?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Contact Messages
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Submissions from the public Contact Form and their SendGrid email delivery status.
        </p>
      </div>

      {loading ? (
        <div className="h-40 animate-pulse rounded-2xl bg-slate-200/70" />
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Mail className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-800">
            No messages received yet
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((msg) => (
            <div
              key={msg.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    {msg.subject}
                  </h2>
                  <p className="text-xs text-slate-600">
                    {msg.sender_name} &lt;{msg.sender_email}&gt; ·{" "}
                    {new Date(msg.created_at).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                      msg.email_sent
                        ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {msg.email_sent ? "SendGrid Sent" : msg.delivery_status}
                  </span>
                  <button
                    type="button"
                    onClick={() => remove(msg.id)}
                    aria-label="Delete message"
                    className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-wrap rounded-xl bg-slate-50 p-3.5 text-sm text-slate-700">
                {msg.message}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
