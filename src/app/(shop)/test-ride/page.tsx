import { ProductImage } from "@/components/shop/ProductImage";
import { photo } from "@/lib/images";
import Link from "next/link";
import type { Metadata } from "next";
import { routeMetadata } from "@/lib/seo";

export function generateMetadata(): Metadata {
  return routeMetadata("/test-ride", "Book a Test Ride");
}

export default function TestRidePage() {
  return (
    <div className="min-h-screen bg-background">
      <section className="relative min-h-[70vh] overflow-hidden">
        <div className="absolute inset-0">
          <ProductImage src={photo("riderYellowBike", 1800)} alt="Test ride bicycle" priority />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-black/30" />
        <div className="relative mx-auto flex min-h-[70vh] max-w-7xl flex-col justify-end px-5 pb-16 pt-8 sm:pt-12 lg:px-8">
          <p className="text-xs uppercase tracking-[0.35em] text-accent">
            Experience
          </p>
          <h1 className="mt-4 text-5xl font-semibold tracking-tight text-white sm:text-7xl">
            TEST RIDE
          </h1>
          <p className="mt-4 max-w-lg text-lg text-white/70">
            Don&apos;t just look at it. Ride it.
          </p>
          <Link
            href="/contact"
            className="mt-8 inline-flex w-fit rounded-full bg-accent px-8 py-4 text-xs font-bold uppercase tracking-[0.22em] text-black accent-glow"
          >
            Book a Test Ride →
          </Link>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-6 px-5 py-16 sm:grid-cols-2 lg:grid-cols-4 lg:px-8">
        {["BIKE", "DATE", "TIME", "STORE"].map((step, i) => (
          <div
            key={step}
            className="rounded-2xl border border-white/10 bg-surface p-6"
          >
            <p className="text-[10px] uppercase tracking-[0.3em] text-accent">
              0{i + 1}
            </p>
            <p className="mt-3 text-lg font-semibold text-white">{step}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
