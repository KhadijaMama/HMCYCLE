"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, MessageCirclePlus, Send } from "lucide-react";
import { ensureWaConversation, markWaConversationRead, normalizeWaPhone } from "@/commerce/actions";
import { useCommerce } from "@/commerce/store";
import type { WaConversation, WaTemplate } from "@/commerce/types";
import { useStaffSession } from "@/admin/session";
import { Badge, Button, EmptyState, Field, Input, Modal, PageHeader, SearchInput, Select, Textarea } from "@/admin/ui";
import { SAMPLE_MESSAGE_ID, sendWhatsApp } from "@/components/whatsapp/waClient";
import { TemplateModal } from "@/admin/components/whatsapp/TemplateModal";
import { SampleModeBanner, StatusTicks, WaNav, formatPhone, useWaServerStatus } from "@/admin/components/whatsapp/WaShared";
import { useNow } from "@/admin/components/whatsapp/useNow";
import { cn } from "@/lib/utils";

const DAY_MS = 24 * 60 * 60 * 1000;

function timeLabel(iso: string) {
  return new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

function dayLabel(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

function listTime(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export default function WhatsAppChatsPage() {
  const state = useCommerce();
  const { staff } = useStaffSession();
  const server = useWaServerStatus();
  const now = useNow();
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [templateOpen, setTemplateOpen] = useState(false);
  const [newOpen, setNewOpen] = useState(false);

  const wa = state.whatsapp;
  const query = search.trim().toLowerCase();
  const queryDigits = query.replace(/\D/g, "");
  const conversations = [...wa.conversations]
    .filter((c) => !query || c.name.toLowerCase().includes(query) || (queryDigits !== "" && c.phone.includes(queryDigits)))
    .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));

  const lastMessage = new Map<string, (typeof wa.messages)[number]>();
  for (const m of wa.messages) {
    const prev = lastMessage.get(m.conversationId);
    if (!prev || prev.at <= m.at) lastMessage.set(m.conversationId, m);
  }

  const chat = wa.conversations.find((c) => c.id === selectedId) ?? null;
  const chatId = chat?.id ?? null;
  const chatMessages = chatId
    ? wa.messages.filter((m) => m.conversationId === chatId).sort((a, b) => a.at.localeCompare(b.at))
    : [];
  const messages = chatMessages.map((m, i) => {
    const day = dayLabel(m.at);
    return { m, day, showDay: i === 0 || dayLabel(chatMessages[i - 1].at) !== day };
  });

  const customer = chat?.customerId ? state.customers.find((c) => c.id === chat.customerId) ?? null : null;
  const customerOrders = customer ? state.orders.filter((o) => o.customerId === customer.id && o.channel === "ONLINE") : [];
  const openOrders = customerOrders.filter((o) => !["DELIVERED", "CANCELLED", "RETURNED"].includes(o.status)).length;
  const latestOrder = [...customerOrders].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null;

  const windowEndsAt = chat?.lastInboundAt ? new Date(chat.lastInboundAt).getTime() + DAY_MS : 0;
  const windowOpen = now > 0 && windowEndsAt > now;
  const hoursLeft = windowOpen ? Math.max(0, Math.floor((windowEndsAt - now) / 3600000)) : 0;
  const minutesLeft = windowOpen ? Math.floor(((windowEndsAt - now) % 3600000) / 60000) : 0;

  const open = (c: WaConversation) => {
    setSelectedId(c.id);
    setError("");
    setDraft("");
    if (c.unread > 0) markWaConversationRead(c.id);
  };

  const sendText = async () => {
    if (!chat || !draft.trim()) return;
    setSending(true);
    setError("");
    const result = await sendWhatsApp({ conversationId: chat.id, phone: chat.phone, kind: "text", text: draft, sentBy: staff?.name ?? "Staff" });
    setSending(false);
    if (result.ok) setDraft("");
    else setError(result.error);
  };

  const sendTemplate = async (template: WaTemplate, params: string[]) => {
    if (!chat) return;
    setSending(true);
    setError("");
    const result = await sendWhatsApp({ conversationId: chat.id, phone: chat.phone, kind: "template", template, params, sentBy: staff?.name ?? "Staff" });
    setSending(false);
    if (result.ok) setTemplateOpen(false);
    else setError(result.error);
  };

  return (
    <div>
      <PageHeader
        title="WhatsApp"
        subtitle="Chat with customers and send order updates on WhatsApp."
        actions={
          <Button onClick={() => setNewOpen(true)}>
            <MessageCirclePlus className="h-4 w-4" /> New chat
          </Button>
        }
      />
      <WaNav />
      {!server.loading && <SampleModeBanner configured={server.configured} simulate={wa.settings.simulate} />}
      {!wa.settings.enabled && (
        <div className="mb-5 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-700">
          WhatsApp messaging is turned off. <Link href="/admin/whatsapp/settings" className="font-medium underline">Turn it on in Settings</Link>.
        </div>
      )}

      <div className="grid h-[calc(100vh-260px)] min-h-[520px] overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm md:grid-cols-[320px_1fr]">
        {/* Conversation list */}
        <aside className={cn("flex min-h-0 flex-col border-r border-zinc-200", chat && "hidden md:flex")}>
          <div className="border-b border-zinc-100 p-3">
            <SearchInput value={search} onChange={setSearch} placeholder="Search name or number" />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {conversations.length === 0 && <EmptyState title="No chats" text="Start a new chat or wait for customers to message you." />}
            {conversations.map((c) => {
              const last = lastMessage.get(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => open(c)}
                  className={cn(
                    "flex w-full items-start gap-3 border-b border-zinc-100 px-3 py-3 text-left hover:bg-zinc-50",
                    c.id === selectedId && "bg-lime-50",
                  )}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-semibold text-emerald-800">
                    {c.name.replace(/[^A-Za-z]/g, "").slice(0, 1).toUpperCase() || "#"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-zinc-900">{c.name}</span>
                      <span className="shrink-0 text-[11px] text-zinc-400">{listTime(c.lastMessageAt)}</span>
                    </span>
                    <span className="mt-0.5 flex items-center justify-between gap-2">
                      <span className="truncate text-xs text-zinc-500">
                        {last ? `${last.direction === "OUT" ? "You: " : ""}${last.text}` : formatPhone(c.phone)}
                      </span>
                      {c.unread > 0 && (
                        <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 px-1.5 text-[10px] font-bold text-white">
                          {c.unread}
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Chat panel */}
        <section className={cn("flex min-h-0 flex-col", !chat && "hidden md:flex")}>
          {!chat ? (
            <div className="flex flex-1 items-center justify-center bg-zinc-50">
              <EmptyState title="Select a chat" text="Choose a conversation on the left, or start a new one." />
            </div>
          ) : (
            <>
              <header className="flex items-center gap-3 border-b border-zinc-200 px-4 py-3">
                <button type="button" onClick={() => setSelectedId(null)} className="rounded-md p-1 text-zinc-500 hover:bg-zinc-100 md:hidden" aria-label="Back to chats">
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-zinc-900">{chat.name}</p>
                  <p className="text-xs text-zinc-500">
                    {formatPhone(chat.phone)}
                    {customer && (
                      <>
                        {" · "}
                        <Link href={`/admin/customers/${customer.id}`} className="font-medium text-zinc-700 underline">View customer</Link>
                      </>
                    )}
                  </p>
                </div>
                {customer && <Badge tone={openOrders ? "blue" : "gray"}>{openOrders} open order{openOrders === 1 ? "" : "s"}</Badge>}
              </header>

              <div className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-[#efeae2] px-3 py-4 sm:px-6">
                {messages.length === 0 && <p className="text-center text-xs text-zinc-500">No messages yet.</p>}
                {messages.map(({ m, day, showDay }) => {
                  const out = m.direction === "OUT";
                  return (
                    <div key={m.id}>
                      {showDay && (
                        <p className="my-3 text-center">
                          <span className="rounded-md bg-white/80 px-2 py-1 text-[11px] text-zinc-600 shadow-sm">{day}</span>
                        </p>
                      )}
                      <div className={cn("flex", out ? "justify-end" : "justify-start")}>
                        <div
                          className={cn(
                            "max-w-[85%] rounded-lg px-3 py-2 text-sm shadow-sm sm:max-w-[70%]",
                            out ? "rounded-tr-none bg-[#d9fdd3] text-zinc-900" : "rounded-tl-none bg-white text-zinc-900",
                          )}
                        >
                          {m.kind === "template" && (
                            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">Template · {m.templateName}</p>
                          )}
                          <p className="whitespace-pre-wrap break-words">{m.text}</p>
                          <p className="mt-1 flex items-center justify-end gap-1.5 text-[10px] text-zinc-500">
                            {out && m.waMessageId === SAMPLE_MESSAGE_ID && <span className="rounded bg-amber-100 px-1 text-amber-800">Sample</span>}
                            {out && m.sentBy && <span>{m.sentBy}</span>}
                            <span>{timeLabel(m.at)}</span>
                            {out && <StatusTicks status={m.status} error={m.error} />}
                          </p>
                          {m.status === "FAILED" && m.error && <p className="mt-1 text-[11px] text-red-600">{m.error}</p>}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <footer className="border-t border-zinc-200 p-3">
                {error && <p className="mb-2 text-xs text-red-600">{error}</p>}
                {windowOpen ? (
                  <>
                    <p className="mb-2 text-[11px] text-zinc-500">
                      Free text replies are allowed for {hoursLeft}h {minutesLeft}m more (24 hours after the customer&apos;s last message).
                    </p>
                    <div className="flex items-end gap-2">
                      <Textarea
                        rows={2}
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            void sendText();
                          }
                        }}
                        placeholder="Type a message"
                        className="min-h-[44px] flex-1 resize-none"
                        maxLength={4096}
                      />
                      <div className="flex flex-col gap-1.5">
                        <Button onClick={() => void sendText()} disabled={sending || !draft.trim()} aria-label="Send message">
                          <Send className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="secondary" onClick={() => setTemplateOpen(true)}>Template</Button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-zinc-500">
                      {now === 0
                        ? "Checking…"
                        : "The customer hasn't messaged in the last 24 hours, so WhatsApp only allows an approved template message."}
                    </p>
                    <Button onClick={() => setTemplateOpen(true)} disabled={sending}>Send template</Button>
                  </div>
                )}
              </footer>
            </>
          )}
        </section>
      </div>

      {templateOpen && chat && (
        <TemplateModal
          open
          onClose={() => setTemplateOpen(false)}
          onSend={(t, p) => void sendTemplate(t, p)}
          order={latestOrder}
          customerName={chat.name}
          sending={sending}
        />
      )}
      {newOpen && (
        <NewChatModal
          onClose={() => setNewOpen(false)}
          onCreated={(c) => {
            setNewOpen(false);
            open(c);
          }}
        />
      )}
    </div>
  );
}

function NewChatModal({ onClose, onCreated }: { onClose: () => void; onCreated: (c: WaConversation) => void }) {
  const state = useCommerce();
  const [customerId, setCustomerId] = useState("");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const create = () => {
    const customer = state.customers.find((c) => c.id === customerId);
    const number = normalizeWaPhone(customer ? customer.phone : phone);
    if (number.length < 10 || number.length > 15) return setError("Enter a valid mobile number");
    onCreated(ensureWaConversation(number, customer ? customer.name : name.trim(), customer?.id ?? null));
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="New chat"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={create}>Open chat</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Customer">
          <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
            <option value="">Someone else (type a number)</option>
            {state.customers.map((c) => (
              <option key={c.id} value={c.id}>{c.name} · {c.phone}</option>
            ))}
          </Select>
        </Field>
        {!customerId && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Mobile number" hint="10-digit Indian numbers get +91 added">
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98765 43210" inputMode="tel" />
            </Field>
            <Field label="Name">
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Customer name" />
            </Field>
          </div>
        )}
        {error && <p className="text-xs text-red-600">{error}</p>}
        <p className="text-xs text-zinc-500">A new chat starts with a template message, because the customer has not messaged you yet.</p>
      </div>
    </Modal>
  );
}
