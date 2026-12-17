"use client";

import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { useCatalog } from "@/commerce/catalog";

const HELP_LINKS = [
  { label: "My Account", href: "/account" },
  { label: "Track Your Order", href: "/track-order" },
  { label: "Wishlist", href: "/wishlist" },
  { label: "Book a Test Ride", href: "/test-ride" },
  { label: "Service & Repair", href: "/service" },
  { label: "Find Your Ride", href: "/find-your-ride" },
  { label: "Shop by Age", href: "/shop-by-age" },
  { label: "Contact Us", href: "/contact" },
];

export function Footer() {
  const { catalog, state } = useCatalog();
  const shops = state.locations.filter((l) => l.active && l.type === "SHOP");
  const settings = state.settings;
  const published = state.content.pages
    .filter((p) => p.status === "PUBLISHED")
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const legalPages = published.filter((p) => p.footerGroup === "legal");
  const companyPages = published.filter((p) => p.footerGroup === "company");
  const social = state.content.social;

  return (
    <footer className="mt-auto border-t border-white/10 bg-black pb-20 lg:pb-0">
      <div className="mx-auto max-w-7xl px-5 py-14 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
          <div>
            <p className="text-base font-bold tracking-[0.25em] text-white">
              HM<span className="text-accent"> CYCLE</span>
            </p>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/50">
              Bicycles, e-bikes and accessories from the brands you trust. Buy online or visit our stores.
            </p>
            <ul className="mt-5 space-y-2.5 text-sm text-white/70">
              {settings.supportPhone && (
                <li>
                  <a href={`tel:${settings.supportPhone.replace(/\s/g, "")}`} className="flex items-center gap-2 hover:text-accent">
                    <Phone className="h-4 w-4 text-accent" /> {settings.supportPhone}
                  </a>
                </li>
              )}
              {settings.supportEmail && (
                <li>
                  <a href={`mailto:${settings.supportEmail}`} className="flex items-center gap-2 hover:text-accent">
                    <Mail className="h-4 w-4 text-accent" /> {settings.supportEmail}
                  </a>
                </li>
              )}
            </ul>
          </div>

          <FooterColumn title="Shop">
            <FooterLink href="/products">All Products</FooterLink>
            {catalog.topCategories
              .filter((c) => c.productCount > 0)
              .map((c) => (
                <FooterLink key={c.id} href={`/categories/${c.slug}`}>{c.name}</FooterLink>
              ))}
            <FooterLink href="/brands">All Brands</FooterLink>
          </FooterColumn>

          <FooterColumn title="Help">
            {HELP_LINKS.map((l) => (
              <FooterLink key={l.href} href={l.href}>{l.label}</FooterLink>
            ))}
            <FooterLink href="/blog">Blog</FooterLink>
            {companyPages.map((p) => (
              <FooterLink key={p.id} href={`/${p.slug}`}>{p.title}</FooterLink>
            ))}
          </FooterColumn>

          <FooterColumn title="Our Stores">
            {shops.map((shop) => (
              <li key={shop.id} className="text-sm text-white/60">
                <p className="flex items-start gap-2 font-medium text-white/85">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> {shop.name}
                </p>
                <p className="ml-6 mt-0.5 text-xs">{shop.address}, {shop.city}</p>
                {shop.phone && <p className="ml-6 text-xs">{shop.phone}</p>}
              </li>
            ))}
          </FooterColumn>
        </div>

        {legalPages.length > 0 && (
          <div className="mt-12 flex flex-wrap gap-x-5 gap-y-2 border-t border-white/10 pt-6">
            {legalPages.map((p) => (
              <Link key={p.id} href={`/${p.slug}`} className="text-xs text-white/55 hover:text-accent">
                {p.title}
              </Link>
            ))}
          </div>
        )}
        <div className="mt-6 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-white/40 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {settings.storeName || "HM Cycle"}, Surat. All rights reserved.</p>
          <div className="flex items-center gap-4">
            {social.instagram && <a href={social.instagram} target="_blank" rel="noreferrer" className="hover:text-accent">Instagram</a>}
            {social.facebook && <a href={social.facebook} target="_blank" rel="noreferrer" className="hover:text-accent">Facebook</a>}
            {social.youtube && <a href={social.youtube} target="_blank" rel="noreferrer" className="hover:text-accent">YouTube</a>}
            {social.whatsapp && <a href={`https://wa.me/${social.whatsapp}`} target="_blank" rel="noreferrer" className="hover:text-accent">WhatsApp</a>}
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-xs font-semibold uppercase tracking-[0.25em] text-white/40">{title}</h3>
      <ul className="mt-4 space-y-2.5">{children}</ul>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="text-sm text-white/70 transition hover:text-accent">
        {children}
      </Link>
    </li>
  );
}
