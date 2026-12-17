import type { Metadata } from "next";
import { Suspense } from "react";
import { CompletePayment } from "@/components/checkout/CompletePayment";

export const metadata: Metadata = { title: "Completing payment", robots: { index: false, follow: false } };

export default function CheckoutCompletePage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-xl px-5 py-24 text-center text-sm text-white/55">Checking your payment…</div>}>
      <CompletePayment />
    </Suspense>
  );
}
