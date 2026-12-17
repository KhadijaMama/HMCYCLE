"use client";

import { CartProvider } from "@/context/CartContext";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { SitePopup } from "@/components/home/SitePopup";
import { WhatsAppAutomation } from "@/components/whatsapp/WhatsAppAutomation";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <CartProvider>
      {children}
      <CartDrawer />
      <SitePopup />
      <WhatsAppAutomation />
    </CartProvider>
  );
}
