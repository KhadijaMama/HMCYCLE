import Link from "next/link";
import type { Metadata } from "next";
import { routeMetadata } from "@/lib/seo";

export function generateMetadata(): Metadata {
  return routeMetadata("/service", "Cycle Service & Repair");
}

const services = [
  {
    title: "BASIC SERVICE",
    desc: "Tune-up essentials — brakes, gears, safety check.",
    price: "₹799",
  },
  {
    title: "PREMIUM SERVICE",
    desc: "Deep clean, drivetrain care, performance alignment.",
    price: "₹1,999",
  },
  {
    title: "FULL SERVICE",
    desc: "Complete overhaul for peak season readiness.",
    price: "₹3,499",
  },
  {
    title: "BIKE REPAIR",
    desc: "Diagnostics and repairs for frames, wheels, electronics.",
    price: "From ₹499",
  },
];

export default function ServicePage() {
  return (
    <div className="min-h-screen bg-background px-5 pb-24 pt-8 sm:pt-12 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <p className="text-xs uppercase tracking-[0.35em] text-accent">Service</p>
        <h1 className="mt-4 max-w-3xl text-4xl font-semibold tracking-tight text-white sm:text-6xl">
          KEEP YOUR RIDE MOVING.
        </h1>
        <p className="mt-5 max-w-xl text-white/55">
          Precision maintenance with cinematic care — book a slot and we keep
          your machine race-ready.
        </p>

        <div className="mt-14 grid gap-4 md:grid-cols-2">
          {services.map((s) => (
            <div
              key={s.title}
              className="rounded-3xl border border-white/10 bg-surface-elevated p-7 transition hover:border-accent/40"
            >
              <div className="mb-6 h-12 w-12 rounded-full border border-accent/40 bg-accent-dim" />
              <h2 className="text-xl font-semibold tracking-wide text-white">
                {s.title}
              </h2>
              <p className="mt-3 text-sm text-white/55">{s.desc}</p>
              <p className="mt-6 text-2xl font-semibold text-accent">{s.price}</p>
              <Link
                href="/contact"
                className="mt-6 inline-flex text-xs font-bold uppercase tracking-[0.2em] text-white hover:text-accent"
              >
                Book Service →
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
