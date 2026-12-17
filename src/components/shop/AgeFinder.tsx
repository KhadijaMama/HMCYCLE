"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { AGE_GROUPS } from "@/lib/age-groups";
import { cn } from "@/lib/utils";

/** Pick a rider age or an age group; updates the /shop-by-age URL. */
export function AgeFinder({ initialAge, initialGroup }: { initialAge?: number; initialGroup?: string }) {
  const router = useRouter();
  const [age, setAge] = useState(initialAge?.toString() ?? "");
  const [error, setError] = useState("");

  const searchAge = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(age, 10);
    if (Number.isNaN(parsed) || parsed < 0 || parsed > 75) {
      setError("Enter an age between 0 and 75");
      return;
    }
    setError("");
    router.push(`/shop-by-age?age=${parsed}`);
  };

  return (
    <div className="rounded-3xl border border-white/10 bg-surface p-5 sm:p-6">
      <h2 className="text-lg font-semibold text-white">Find the right size</h2>
      <p className="mt-1 text-sm text-white/55">Enter the rider&apos;s age, or pick an age group.</p>

      <form onSubmit={searchAge} className="mt-4 flex gap-2">
        <input
          type="number"
          inputMode="numeric"
          min={0}
          max={75}
          value={age}
          onChange={(e) => setAge(e.target.value)}
          placeholder="Rider age (0–75)"
          aria-label="Rider age"
          className="min-w-0 flex-1 rounded-full border border-white/15 bg-black/40 px-4 py-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-accent"
        />
        <button type="submit" className="inline-flex items-center gap-2 rounded-full bg-accent px-5 text-xs font-bold uppercase tracking-wider text-black hover:bg-white">
          <Search className="h-4 w-4" /> Find
        </button>
      </form>
      {error && <p className="mt-2 text-xs text-red-300">{error}</p>}

      <div className="-mx-5 mt-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
        {AGE_GROUPS.map((group) => (
          <button
            key={group.id}
            type="button"
            onClick={() => router.push(`/shop-by-age?group=${group.id}`)}
            aria-pressed={initialGroup === group.id}
            className={cn(
              "shrink-0 rounded-full border px-4 py-2 text-sm transition",
              initialGroup === group.id
                ? "border-accent bg-accent font-semibold text-black"
                : "border-white/15 text-white/75 hover:border-accent hover:text-accent",
            )}
          >
            <span aria-hidden>{group.emoji}</span> {group.shortLabel} · {group.label}
          </button>
        ))}
      </div>
    </div>
  );
}
