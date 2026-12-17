"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, CheckCheck, Clock, Info, AlertCircle } from "lucide-react";
import { WA_PLACEHOLDERS } from "@/commerce/labels";
import type { WaMessageStatus, WaTemplate } from "@/commerce/types";
import { Input } from "@/admin/ui";
import { cn } from "@/lib/utils";
import { templateParamCount } from "@/components/whatsapp/waClient";

/* ------------------------------------------------------------------ */
/* Sub navigation                                                      */
/* ------------------------------------------------------------------ */

const LINKS = [
  { href: "/admin/whatsapp", label: "Chats" },
  { href: "/admin/whatsapp/send", label: "Send message" },
  { href: "/admin/whatsapp/templates", label: "Templates" },
  { href: "/admin/whatsapp/settings", label: "Settings" },
];

export function WaNav() {
  const pathname = usePathname();
  return (
    <nav className="mb-5 flex gap-1 overflow-x-auto rounded-lg bg-zinc-100 p-1">
      {LINKS.map((l) => {
        const active = l.href === "/admin/whatsapp" ? pathname === l.href : pathname.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={cn(
              "shrink-0 rounded-md px-3 py-1.5 text-sm font-medium transition",
              active ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-600 hover:text-zinc-900",
            )}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}

/* ------------------------------------------------------------------ */
/* Server key status                                                   */
/* ------------------------------------------------------------------ */

export type WaServerStatus = {
  loading: boolean;
  configured: boolean;
  variables: { name: string; set: boolean }[];
  extras: Record<string, boolean | string>;
};

/** Which WhatsApp env variables are set on the server (never the values). */
export function useWaServerStatus(): WaServerStatus {
  const [status, setStatus] = useState<WaServerStatus>({ loading: true, configured: false, variables: [], extras: {} });
  useEffect(() => {
    let alive = true;
    fetch("/api/integrations/status", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (!alive) return;
        const wa = data?.status?.whatsapp;
        setStatus({
          loading: false,
          configured: Boolean(wa?.configured),
          variables: wa?.variables ?? [],
          extras: data?.extras ?? {},
        });
      })
      .catch(() => alive && setStatus((s) => ({ ...s, loading: false })));
    return () => {
      alive = false;
    };
  }, []);
  return status;
}

export function SampleModeBanner({ configured, simulate }: { configured: boolean; simulate: boolean }) {
  if (configured) return null;
  return (
    <div className="mb-5 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <Info className="mt-0.5 h-4 w-4 shrink-0" />
      <div>
        <p className="font-medium">
          {simulate ? "Sample mode — messages are saved here but not sent." : "WhatsApp is not connected — messages will fail."}{" "}
          <Link href="/admin/whatsapp/settings" className="underline">Add your Meta keys in Settings.</Link>
        </p>
        <p className="mt-0.5 text-xs text-amber-800">
          Incoming customer messages appear here once the backend is connected. The chats shown now are sample chats.
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Message status ticks                                                */
/* ------------------------------------------------------------------ */

export function StatusTicks({ status, error }: { status: WaMessageStatus; error?: string }) {
  switch (status) {
    case "QUEUED":
      return <Clock className="h-3.5 w-3.5 text-zinc-400" aria-label="Sending" />;
    case "SENT":
      return <Check className="h-3.5 w-3.5 text-zinc-500" aria-label="Sent" />;
    case "DELIVERED":
      return <CheckCheck className="h-3.5 w-3.5 text-zinc-500" aria-label="Delivered" />;
    case "READ":
      return <CheckCheck className="h-3.5 w-3.5 text-sky-500" aria-label="Read" />;
    case "FAILED":
      return (
        <span title={error || "Failed"} className="inline-flex items-center gap-0.5 text-red-600">
          <AlertCircle className="h-3.5 w-3.5" /> <span className="text-[10px]">Failed</span>
        </span>
      );
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/* WhatsApp-style preview bubble                                       */
/* ------------------------------------------------------------------ */

export function WaPreview({ template, body, empty = "Choose a template to see the preview" }: { template?: WaTemplate | null; body: string; empty?: string }) {
  return (
    <div className="rounded-xl bg-[#e5ddd5] p-4">
      {body ? (
        <div className="ml-auto max-w-[90%] rounded-lg rounded-tr-none bg-[#dcf8c6] px-3 py-2 text-sm text-zinc-900 shadow-sm">
          {template?.header && <p className="mb-1 font-semibold">{template.header}</p>}
          <p className="whitespace-pre-wrap break-words">{body}</p>
          {template?.footer && <p className="mt-1 text-xs text-zinc-500">{template.footer}</p>}
          {template && template.buttons.length > 0 && (
            <div className="mt-2 space-y-1 border-t border-black/10 pt-2">
              {template.buttons.map((b) => (
                <p key={b} className="text-center text-xs font-medium text-sky-700">{b}</p>
              ))}
            </div>
          )}
        </div>
      ) : (
        <p className="text-center text-xs text-zinc-600">{empty}</p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Template parameter inputs with placeholder chips                    */
/* ------------------------------------------------------------------ */

export function ParamInputs({
  template,
  values,
  onChange,
  chips = true,
  hint,
}: {
  template: WaTemplate | null | undefined;
  values: string[];
  onChange: (values: string[]) => void;
  chips?: boolean;
  hint?: string;
}) {
  const count = templateParamCount(template);
  if (!template) return null;
  if (count === 0) return <p className="text-xs text-zinc-500">This template has no values to fill in.</p>;
  const set = (i: number, v: string) => {
    const next = Array.from({ length: count }, (_, j) => values[j] ?? "");
    next[i] = v;
    onChange(next);
  };
  return (
    <div className="space-y-2.5">
      {hint && <p className="text-xs text-zinc-500">{hint}</p>}
      {Array.from({ length: count }, (_, i) => (
        <div key={i}>
          <div className="flex items-center gap-2">
            <span className="w-10 shrink-0 font-mono text-xs text-zinc-500">{`{{${i + 1}}}`}</span>
            <Input value={values[i] ?? ""} onChange={(e) => set(i, e.target.value)} placeholder="Text or {placeholder}" />
          </div>
          {chips && (
            <div className="ml-12 mt-1 flex flex-wrap gap-1">
              {WA_PLACEHOLDERS.map((p) => (
                <button
                  key={p.token}
                  type="button"
                  title={p.label}
                  onClick={() => set(i, `${values[i] ?? ""}${p.token}`)}
                  className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[10px] text-zinc-600 hover:border-zinc-400 hover:text-zinc-900"
                >
                  {p.token}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

/** Copy text with a short "Copied" state. */
export function CopyButton({ text, className }: { text: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
      className={cn("rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50", className)}
    >
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

export function formatPhone(phone: string) {
  if (phone.startsWith("91") && phone.length === 12) return `+91 ${phone.slice(2, 7)} ${phone.slice(7)}`;
  return `+${phone}`;
}
