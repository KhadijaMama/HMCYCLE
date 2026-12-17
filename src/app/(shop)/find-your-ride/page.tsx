"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { useCatalog, type ShopProduct } from "@/commerce/catalog";
import { ProductCard } from "@/components/products/ProductCard";
import { Container } from "@/components/shop/Sections";
import { cn } from "@/lib/utils";

type Step = { key: string; question: string; options: { value: string; label: string; hint?: string }[] };

const STEPS: Step[] = [
  {
    key: "terrain",
    question: "Where will you ride most?",
    options: [
      { value: "CITY", label: "City & commute", hint: "Roads, traffic, short trips" },
      { value: "ROAD", label: "Open road", hint: "Long, fast rides on tarmac" },
      { value: "TRAIL", label: "Trails & hills", hint: "Dirt, gravel, rough paths" },
      { value: "MIXED", label: "A bit of everything" },
    ],
  },
  {
    key: "who",
    question: "Who is the bike for?",
    options: [
      { value: "CHILD", label: "A child", hint: "Up to 12 years" },
      { value: "TEEN", label: "A teenager", hint: "13 to 17 years" },
      { value: "ADULT", label: "An adult", hint: "18 to 55 years" },
      { value: "SENIOR", label: "A senior", hint: "56 years and up" },
    ],
  },
  {
    key: "priority",
    question: "What matters most?",
    options: [
      { value: "COMFORT", label: "Comfort" },
      { value: "SPEED", label: "Speed" },
      { value: "FITNESS", label: "Fitness" },
      { value: "ADVENTURE", label: "Adventure" },
    ],
  },
  {
    key: "budget",
    question: "What is your budget?",
    options: [
      { value: "0-10000", label: "Under ₹10,000" },
      { value: "10000-25000", label: "₹10,000 – ₹25,000" },
      { value: "25000-50000", label: "₹25,000 – ₹50,000" },
      { value: "50000-", label: "Above ₹50,000" },
    ],
  },
];

const TERRAIN_CATEGORIES: Record<string, string[]> = {
  CITY: ["hybrid-bikes", "road-bikes", "electric-bikes"],
  ROAD: ["road-bikes", "hybrid-bikes"],
  TRAIL: ["mountain-bikes"],
  MIXED: ["hybrid-bikes", "mountain-bikes", "electric-bikes"],
};
const PRIORITY_CATEGORIES: Record<string, string[]> = {
  COMFORT: ["electric-bikes", "hybrid-bikes"],
  SPEED: ["road-bikes"],
  FITNESS: ["hybrid-bikes", "road-bikes"],
  ADVENTURE: ["mountain-bikes"],
};
const RIDER_AGE: Record<string, number> = { CHILD: 8, TEEN: 15, ADULT: 30, SENIOR: 62 };

/** 0–100 match score for one product against the answers. */
function score(p: ShopProduct, a: Record<string, string>) {
  const cats = [p.category.slug, p.rootCategory.slug];
  let points = 0;
  if (TERRAIN_CATEGORIES[a.terrain]?.some((c) => cats.includes(c))) points += 30;
  if (PRIORITY_CATEGORIES[a.priority]?.some((c) => cats.includes(c))) points += 20;
  const age = RIDER_AGE[a.who];
  const fitsAge = (p.ageMin === null || age >= p.ageMin) && (p.ageMax === null || age <= p.ageMax);
  if (fitsAge) points += 30;
  else if (a.who === "CHILD" && p.rootCategory.slug === "kids-bikes") points += 20;
  const [min, max] = (a.budget ?? "0-").split("-").map((v) => (v ? Number(v) : undefined));
  const inBudget = p.price >= (min ?? 0) && (max === undefined || p.price <= max);
  if (inBudget) points += 20;
  else if (max !== undefined && p.price <= max * 1.2) points += 8;
  return points;
}

export default function FindYourRidePage() {
  const { ready, catalog } = useCatalog();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const done = step >= STEPS.length;

  const results = useMemo(() => {
    if (!done) return [];
    return catalog.products
      .filter((p) => p.inStock && p.rootCategory.slug !== "accessories")
      .map((p) => ({ product: p, match: score(p, answers) }))
      .filter((r) => r.match >= 50)
      .sort((a, b) => b.match - a.match || b.product.sold - a.product.sold)
      .slice(0, 4);
  }, [done, catalog.products, answers]);

  const choose = (value: string) => {
    setAnswers((prev) => ({ ...prev, [STEPS[step].key]: value }));
    setStep((s) => s + 1);
  };
  const restart = () => {
    setAnswers({});
    setStep(0);
  };

  return (
    <Container className="pb-28 pt-6 sm:pt-8 lg:pb-16">
      <div className="mx-auto max-w-3xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-accent">Bike finder</p>
        <h1 className="mt-2 text-3xl font-semibold text-white sm:text-4xl">Find your ride</h1>
        <p className="mt-2 text-sm text-white/55">Answer four quick questions and we&apos;ll match bikes from every brand we stock.</p>

        <div className="mt-6 flex gap-1.5" aria-hidden>
          {STEPS.map((s, i) => (
            <div key={s.key} className={cn("h-1 flex-1 rounded-full", i < step || done ? "bg-accent" : i === step ? "bg-accent/50" : "bg-white/10")} />
          ))}
        </div>

        {!done ? (
          <div className="mt-8">
            <p className="text-xs text-white/45">Question {step + 1} of {STEPS.length}</p>
            <h2 className="mt-1 text-xl font-semibold text-white sm:text-2xl">{STEPS[step].question}</h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {STEPS[step].options.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  onClick={() => choose(o.value)}
                  className={cn(
                    "rounded-2xl border bg-surface-elevated px-5 py-4 text-left transition hover:border-accent",
                    answers[STEPS[step].key] === o.value ? "border-accent" : "border-white/10",
                  )}
                >
                  <span className="block font-medium text-white">{o.label}</span>
                  {o.hint && <span className="mt-0.5 block text-xs text-white/45">{o.hint}</span>}
                </button>
              ))}
            </div>
            {step > 0 && (
              <button type="button" onClick={() => setStep((s) => s - 1)} className="mt-5 inline-flex items-center gap-1 text-sm text-white/55 hover:text-white">
                <ChevronLeft className="h-4 w-4" /> Back
              </button>
            )}
          </div>
        ) : (
          <div className="mt-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-semibold text-white sm:text-2xl">Your best matches</h2>
              <button type="button" onClick={restart} className="rounded-full border border-white/20 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:border-accent hover:text-accent">
                Start again
              </button>
            </div>
          </div>
        )}
      </div>

      {done && (
        <div className="mt-6">
          {!ready ? null : results.length === 0 ? (
            <div className="mx-auto max-w-3xl rounded-3xl border border-dashed border-white/15 px-6 py-12 text-center">
              <p className="text-white">No close match right now.</p>
              <p className="mt-1 text-sm text-white/50">Try a different budget, or browse the full range.</p>
              <Link href="/products" className="mt-5 inline-block rounded-full bg-accent px-7 py-3 text-xs font-bold uppercase tracking-wider text-black">
                Browse all products
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {results.map(({ product, match }) => (
                <div key={product.id}>
                  <p className="mb-2 text-center text-xs font-semibold text-accent">{match}% match</p>
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Container>
  );
}
