import type { Metadata } from "next";
import CartPageClient from "./CartPageClient";

export const metadata: Metadata = {
  title: "Shopping Cart",
  robots: { index: false, follow: true },
};

export default function Page() {
  return <CartPageClient />;
}
