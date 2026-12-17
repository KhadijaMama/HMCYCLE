"use client";

import { useState } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import { useCommerce } from "@/commerce/store";
import { inputClass } from "@/components/account/styles";

export default function ContactPage() {
  const state = useCommerce();
  const settings = state.settings;
  const shops = state.locations.filter((l) => l.active && l.type === "SHOP");
  const [sent, setSent] = useState(false);

  return (
    <div className="mx-auto max-w-7xl px-5 pb-20 pt-8 sm:pt-12 lg:px-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-accent">Contact</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">We&apos;re here to help</h1>
      <p className="mt-2 max-w-xl text-sm text-white/55">
        Need help choosing the right bicycle, an order update or a service booking? Call, email or visit a store.
      </p>

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {settings.supportPhone && (
              <a href={`tel:${settings.supportPhone.replace(/\s/g, "")}`} className="rounded-2xl border border-white/10 bg-surface p-5 hover:border-accent/40">
                <Phone className="h-5 w-5 text-accent" />
                <p className="mt-3 text-xs uppercase tracking-wider text-white/40">Call us</p>
                <p className="mt-1 font-medium text-white">{settings.supportPhone}</p>
              </a>
            )}
            {settings.supportEmail && (
              <a href={`mailto:${settings.supportEmail}`} className="rounded-2xl border border-white/10 bg-surface p-5 hover:border-accent/40">
                <Mail className="h-5 w-5 text-accent" />
                <p className="mt-3 text-xs uppercase tracking-wider text-white/40">Email</p>
                <p className="mt-1 break-all font-medium text-white">{settings.supportEmail}</p>
              </a>
            )}
          </div>
          {shops.map((shop) => (
            <div key={shop.id} className="rounded-2xl border border-white/10 bg-surface p-5">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
                <div className="min-w-0">
                  <p className="font-medium text-white">{shop.name}</p>
                  <p className="mt-1 text-sm text-white/55">{shop.address}, {shop.city}</p>
                  {shop.phone && <a href={`tel:${shop.phone.replace(/\s/g, "")}`} className="mt-1 block text-sm text-white/55 hover:text-accent">{shop.phone}</a>}
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${shop.address}, ${shop.city}`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-block text-xs font-semibold uppercase tracking-wider text-accent"
                  >
                    Get directions →
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSent(true);
          }}
          className="h-fit space-y-4 rounded-3xl border border-white/10 bg-surface p-6"
        >
          <h2 className="text-lg font-semibold text-white">Send us a message</h2>
          {sent ? (
            <p className="rounded-xl bg-accent-dim p-4 text-sm text-accent">
              Thanks! In sample mode messages are not sent anywhere yet. Please call or email us for a quick reply.
            </p>
          ) : (
            <>
              <input required placeholder="Your name" className={inputClass} />
              <div className="grid gap-4 sm:grid-cols-2">
                <input required type="tel" placeholder="Mobile number" className={inputClass} />
                <input type="email" placeholder="Email (optional)" className={inputClass} />
              </div>
              <textarea required rows={4} placeholder="How can we help?" className={inputClass} />
              <button type="submit" className="w-full rounded-full bg-accent py-3.5 text-xs font-bold uppercase tracking-[0.2em] text-black">
                Send message
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
