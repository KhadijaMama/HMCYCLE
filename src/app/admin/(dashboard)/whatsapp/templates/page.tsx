"use client";

import { useState } from "react";
import { ExternalLink, RefreshCw } from "lucide-react";
import { saveWhatsAppTemplates } from "@/commerce/actions";
import type { Tone } from "@/commerce/labels";
import { useCommerce } from "@/commerce/store";
import type { WaTemplate, WaTemplateStatus } from "@/commerce/types";
import { Badge, Button, Card, EmptyState, PageHeader, SearchInput, useNotify } from "@/admin/ui";
import { SampleModeBanner, WaNav, WaPreview, useWaServerStatus } from "@/admin/components/whatsapp/WaShared";

const STATUS_TONE: Record<WaTemplateStatus, Tone> = {
  APPROVED: "green",
  PENDING: "amber",
  REJECTED: "red",
  PAUSED: "gray",
};

export default function WhatsAppTemplatesPage() {
  const state = useCommerce();
  const server = useWaServerStatus();
  const notify = useNotify();
  const [search, setSearch] = useState("");
  const [syncing, setSyncing] = useState(false);
  const wa = state.whatsapp;

  const q = search.trim().toLowerCase();
  const templates = wa.templates.filter((t) => !q || t.name.includes(q) || t.body.toLowerCase().includes(q));
  const canSync = server.configured && Boolean(server.extras.WHATSAPP_BUSINESS_ACCOUNT_ID);

  const sync = async () => {
    setSyncing(true);
    try {
      const res = await fetch("/api/whatsapp/templates", { cache: "no-store" });
      const data = (await res.json()) as { ok?: boolean; templates?: WaTemplate[]; error?: string };
      if (data.ok && data.templates) notify(saveWhatsAppTemplates(data.templates), `Synced ${data.templates.length} templates from Meta`);
      else notify({ ok: false, error: data.error || "Could not load templates" }, "");
    } catch {
      notify({ ok: false, error: "Network error: could not reach the server" }, "");
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="WhatsApp"
        subtitle="Message templates approved by Meta. Templates are needed to message customers first."
        actions={
          <Button onClick={() => void sync()} disabled={!canSync || syncing}>
            <RefreshCw className={syncing ? "h-4 w-4 animate-spin" : "h-4 w-4"} /> {syncing ? "Syncing…" : "Sync from Meta"}
          </Button>
        }
      />
      <WaNav />
      {!server.loading && <SampleModeBanner configured={server.configured} simulate={wa.settings.simulate} />}
      {!server.loading && !canSync && (
        <p className="mb-5 text-xs text-zinc-500">
          Sync needs WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_BUSINESS_ACCOUNT_ID on the server. Until then the sample templates below are used.
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <SearchInput value={search} onChange={setSearch} placeholder="Search templates" />
          {templates.length === 0 && (
            <Card>
              <EmptyState title="No templates" text="Create templates in WhatsApp Manager, then press Sync from Meta." />
            </Card>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            {templates.map((t) => (
              <Card key={t.id} padded={false}>
                <div className="flex flex-wrap items-center gap-2 border-b border-zinc-100 px-4 py-3">
                  <p className="mr-auto font-mono text-sm font-semibold text-zinc-900">{t.name}</p>
                  <Badge tone={STATUS_TONE[t.status]}>{t.status.toLowerCase()}</Badge>
                  <Badge>{t.category.toLowerCase()}</Badge>
                  <Badge>{t.language}</Badge>
                </div>
                <div className="p-4">
                  <WaPreview template={t} body={t.body} />
                </div>
              </Card>
            ))}
          </div>
        </div>

        <Card title="How to add a template">
          <ol className="list-decimal space-y-2 pl-4 text-sm text-zinc-600">
            <li>
              Open <strong>business.facebook.com</strong> → <strong>WhatsApp Manager</strong> → <strong>Message templates</strong>.
            </li>
            <li>Click <strong>Create template</strong>. Choose <strong>Utility</strong> for order updates or <strong>Marketing</strong> for offers.</li>
            <li>
              Write the message. Use <code className="rounded bg-zinc-100 px-1">{"{{1}}"}</code>, <code className="rounded bg-zinc-100 px-1">{"{{2}}"}</code> for values such as the customer name and order number.
            </li>
            <li>Submit for review. Utility templates are usually approved within minutes; marketing templates can take up to 24 hours.</li>
            <li>Come back here and press <strong>Sync from Meta</strong>. Then choose templates in Settings → Automations.</li>
          </ol>
          <a
            href="https://business.facebook.com/wa/manage/message-templates/"
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-zinc-900 underline"
          >
            Open WhatsApp Manager <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </Card>
      </div>
    </div>
  );
}
