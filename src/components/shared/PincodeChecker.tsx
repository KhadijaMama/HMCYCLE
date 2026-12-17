"use client";

import { useState } from "react";
import { MapPin } from "lucide-react";

export function PincodeChecker({ compact = false }: { compact?: boolean }) {
  const [pincode, setPincode] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pincode)) {
      setMessage("Please enter a valid 6-digit pincode.");
      return;
    }
    setMessage(`Delivery available to pincode ${pincode}. Happy riding!`);
  };

  return (
    <div
      className={
        compact
          ? "rounded-2xl border border-white/10 bg-surface p-4"
          : "rounded-3xl border border-accent/20 bg-accent-dim p-6"
      }
    >
      <div className="flex items-start gap-3">
        <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
        <div className="flex-1">
          <h3 className="font-semibold text-white">
            Check delivery availability
          </h3>
          {!compact && (
            <p className="mt-1 text-sm text-white/55">
              Enter your pincode before continuing.
            </p>
          )}
          <form onSubmit={handleCheck} className="mt-4 flex flex-wrap gap-2">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={pincode}
              onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
              placeholder="Enter pincode"
              className="min-w-[140px] flex-1 rounded-full border border-white/15 bg-black/50 px-4 py-2.5 text-sm text-white outline-none focus:border-accent"
            />
            <button
              type="submit"
              className="rounded-full bg-accent px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black"
            >
              Check
            </button>
          </form>
          {message && (
            <p className="mt-3 text-sm font-medium text-accent">{message}</p>
          )}
        </div>
      </div>
    </div>
  );
}
