"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Copy, X } from "lucide-react";
import { useCommerce, useHydrated } from "@/commerce/store";
import { ProductImage } from "@/components/shop/ProductImage";

const STORAGE_KEY = "hmcycle-popup-seen";

/** Fingerprint of the popup, so a new popup shows again after an edit. */
function popupKey(title: string, code: string) {
  return `${STORAGE_KEY}:${title}:${code}`;
}

/**
 * Promotional popup managed in the Home Page Builder. Shows after a delay,
 * once per visit / first visit only / every page load, on the home page or
 * every shop page. Never on checkout or admin pages.
 */
export function SitePopup() {
  const popup = useCommerce().content.popup;
  const hydrated = useHydrated();
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const [openFor, setOpenFor] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);

  const allowedHere =
    !pathname.startsWith("/checkout") &&
    !pathname.startsWith("/admin") &&
    !pathname.startsWith("/order-success") &&
    (popup.showOn === "all" || pathname === "/");
  const key = popupKey(popup.title, popup.couponCode);
  const open = openFor === pathname && allowedHere && popup.enabled;

  useEffect(() => {
    if (!hydrated || !popup.enabled || !allowedHere) return;
    const store = popup.frequency === "once" ? localStorage : popup.frequency === "session" ? sessionStorage : null;
    if (store?.getItem(key)) return;
    const timer = setTimeout(() => {
      setOpenFor(pathname);
      store?.setItem(key, "1");
    }, Math.max(0, popup.delaySeconds) * 1000);
    return () => clearTimeout(timer);
  }, [hydrated, popup.enabled, popup.frequency, popup.delaySeconds, allowedHere, key, pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenFor(null);
      if (e.key === "Tab" && dialog.current) {
        // Keep keyboard focus inside the popup.
        const focusable = dialog.current.querySelectorAll<HTMLElement>("a[href], button");
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    const focusTimer = setTimeout(() => dialog.current?.querySelector<HTMLElement>("button")?.focus(), 50);
    return () => {
      window.removeEventListener("keydown", onKey);
      clearTimeout(focusTimer);
    };
  }, [open]);

  const close = () => setOpenFor(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(popup.couponCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[90] flex items-end justify-center p-0 sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.25 }}
        >
          <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={close} />
          <motion.div
            ref={dialog}
            role="dialog"
            aria-modal="true"
            aria-label={popup.title || "Offer"}
            className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-surface shadow-2xl sm:flex-row sm:rounded-3xl"
            initial={reduce ? false : { opacity: 0, y: 40, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: 30, scale: 0.97 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <button
              type="button"
              onClick={close}
              className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur transition hover:bg-black"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
            {popup.image && (
              <div className="relative h-44 shrink-0 bg-black sm:h-auto sm:w-[45%]">
                <ProductImage src={popup.image} alt="" />
                <div className="absolute inset-0 bg-gradient-to-t from-surface/80 to-transparent sm:bg-gradient-to-r sm:from-transparent sm:to-surface/30" />
              </div>
            )}
            <div className="flex flex-1 flex-col justify-center overflow-y-auto p-6 sm:p-8">
              {popup.eyebrow && <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-accent">{popup.eyebrow}</p>}
              {popup.title && <h2 className="mt-2 text-2xl font-semibold leading-tight tracking-tight text-white sm:text-3xl">{popup.title}</h2>}
              {popup.text && <p className="mt-3 text-sm leading-relaxed text-white/60">{popup.text}</p>}
              {popup.couponCode && (
                <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-dashed border-accent/50 bg-accent/5 p-3 pl-5">
                  <span className="font-mono text-xl font-bold tracking-widest text-white">{popup.couponCode}</span>
                  <button
                    type="button"
                    onClick={copy}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white/10 px-4 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-white/20"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-accent" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
              )}
              <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                {popup.buttonLabel && popup.buttonHref && (
                  <Link
                    href={popup.buttonHref}
                    onClick={close}
                    className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-accent px-6 text-xs font-bold uppercase tracking-[0.18em] text-black transition hover:bg-white"
                  >
                    {popup.buttonLabel}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={close}
                  className="inline-flex min-h-12 items-center justify-center rounded-full px-6 text-xs font-semibold uppercase tracking-wider text-white/50 transition hover:text-white"
                >
                  No thanks
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
