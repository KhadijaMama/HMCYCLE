"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bike,
  Boxes,
  ClipboardList,
  CreditCard,
  FileText,
  Home,
  MessageCircle,
  Newspaper,
  Search,
  ExternalLink,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ReceiptText,
  ScrollText,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Store,
  Tag,
  Tags,
  TicketPercent,
  Truck,
  Users,
  Warehouse,
  X,
  type LucideIcon,
} from "lucide-react";
import { changeOwnPassword, staffLogout } from "@/commerce/actions";
import { MODULE_GROUPS, MODULES, ROLE_LABEL } from "@/commerce/labels";
import type { ModuleKey } from "@/commerce/types";
import { useStaffSession } from "@/admin/session";
import { Badge, Button, Field, Input, Modal, ToastProvider, useNotify } from "@/admin/ui";
import { cn } from "@/lib/utils";
import { WhatsAppAutomation } from "@/components/whatsapp/WhatsAppAutomation";

const ICONS: Record<ModuleKey, LucideIcon> = {
  dashboard: LayoutDashboard,
  reports: BarChart3,
  orders: ShoppingCart,
  pos: Store,
  sales: ReceiptText,
  deliveries: Truck,
  customers: Users,
  coupons: TicketPercent,
  products: Package,
  categories: Tags,
  brands: Tag,
  inventory: Boxes,
  locations: Warehouse,
  staff: ShieldCheck,
  activity: ScrollText,
  settings: Settings,
  website: Home,
  pages: FileText,
  blog: Newspaper,
  seo: Search,
  whatsapp: MessageCircle,
  payments: CreditCard,
};

/** Which module a URL belongs to: the longest matching href wins. */
function moduleForPath(pathname: string): ModuleKey | null {
  let best: ModuleKey | null = null;
  let bestLength = -1;
  for (const [key, meta] of Object.entries(MODULES) as [ModuleKey, (typeof MODULES)[ModuleKey]][]) {
    const match = meta.href === "/admin" ? pathname === "/admin" : pathname === meta.href || pathname.startsWith(`${meta.href}/`);
    if (match && meta.href.length > bestLength) {
      best = key;
      bestLength = meta.href.length;
    }
  }
  return best;
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <WhatsAppAutomation />
      <ShellInner>{children}</ShellInner>
    </ToastProvider>
  );
}

function ShellInner({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { hydrated, staff, can, isSuperAdmin } = useStaffSession();
  // The mobile menu is open only on the page where it was opened, so it closes on navigation.
  const [menuOpenOn, setMenuOpenOn] = useState<string | null>(null);
  const menuOpen = menuOpenOn === pathname;
  const setMenuOpen = (open: boolean) => setMenuOpenOn(open ? pathname : null);
  const [passwordOpen, setPasswordOpen] = useState(false);

  useEffect(() => {
    if (hydrated && !staff) router.replace("/admin/login");
  }, [hydrated, staff, router]);

  if (!hydrated || !staff) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-100 text-sm text-zinc-500">
        Loading admin panel…
      </div>
    );
  }

  const currentModule = moduleForPath(pathname);
  const allowed = currentModule ? can(currentModule) : true;
  const firstAllowed = (Object.keys(MODULES) as ModuleKey[]).find((m) => can(m));

  const logout = () => {
    staffLogout();
    router.replace("/admin/login");
  };

  const nav = (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {MODULE_GROUPS.map((group) => {
        const items = (Object.entries(MODULES) as [ModuleKey, (typeof MODULES)[ModuleKey]][]).filter(
          ([key, meta]) => meta.group === group && can(key),
        );
        if (items.length === 0) return null;
        return (
          <div key={group}>
            <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">{group}</p>
            <div className="space-y-0.5">
              {items.map(([key, meta]) => {
                const Icon = ICONS[key];
                const active = currentModule === key;
                return (
                  <Link
                    key={key}
                    href={meta.href}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition",
                      active ? "bg-lime-400 text-zinc-950" : "text-zinc-300 hover:bg-white/5 hover:text-white",
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {meta.label}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );

  const sidebar = (
    <div className="flex h-full flex-col bg-zinc-950 text-white">
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-lime-400 text-zinc-950">
          <Bike className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="font-bold leading-tight">HM Cycle</p>
          <p className="text-xs text-zinc-400">{isSuperAdmin ? "Super Admin Panel" : "Admin Panel"}</p>
        </div>
      </div>
      {nav}
      <div className="space-y-0.5 border-t border-white/10 p-3">
        <Link href="/" target="_blank" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-zinc-300 hover:bg-white/5 hover:text-white">
          <ExternalLink className="h-4 w-4" /> View store
        </Link>
        <button type="button" onClick={logout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-zinc-300 hover:bg-white/5 hover:text-white">
          <LogOut className="h-4 w-4" /> Log out
        </button>
      </div>
    </div>
  );

  return (
    <div className="admin-shell flex min-h-screen bg-zinc-100 text-zinc-900">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block">{sidebar}</aside>

      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-zinc-950/50" onClick={() => setMenuOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72">{sidebar}</div>
          <button type="button" onClick={() => setMenuOpen(false)} className="absolute left-72 top-3 ml-2 rounded-lg bg-white p-2" aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-zinc-200 bg-white/90 px-4 py-3 backdrop-blur lg:px-8">
          <button type="button" onClick={() => setMenuOpen(true)} className="rounded-lg p-1.5 text-zinc-600 hover:bg-zinc-100 lg:hidden" aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex flex-1 items-center gap-2 text-xs text-zinc-500">
            <ClipboardList className="hidden h-4 w-4 sm:block" />
            <span className="hidden sm:inline">Sample data mode: changes are saved in this browser only</span>
          </div>
          <button type="button" onClick={() => setPasswordOpen(true)} className="flex items-center gap-2.5 rounded-lg px-2 py-1 text-left hover:bg-zinc-100" title="Change password">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-900 text-xs font-bold text-lime-400">
              {staff.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
            </div>
            <div className="hidden sm:block">
              <p className="text-sm font-semibold leading-tight text-zinc-900">{staff.name}</p>
              <Badge tone={isSuperAdmin ? "lime" : "gray"} className="mt-0.5">{ROLE_LABEL[staff.role]}</Badge>
            </div>
            <KeyRound className="hidden h-4 w-4 text-zinc-400 sm:block" />
          </button>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 lg:p-8">
          {allowed ? (
            children
          ) : (
            <div className="mx-auto mt-16 max-w-md rounded-xl border border-zinc-200 bg-white p-8 text-center shadow-sm">
              <ShieldCheck className="mx-auto h-10 w-10 text-zinc-300" />
              <h1 className="mt-4 text-lg font-semibold">No access to this module</h1>
              <p className="mt-2 text-sm text-zinc-500">
                Your account cannot open {currentModule ? MODULES[currentModule].label : "this page"}. Ask a super admin to give you access.
              </p>
              {firstAllowed && (
                <Link href={MODULES[firstAllowed].href} className="mt-5 inline-block rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white">
                  Go to {MODULES[firstAllowed].label}
                </Link>
              )}
            </div>
          )}
        </main>
      </div>

      <PasswordModal open={passwordOpen} onClose={() => setPasswordOpen(false)} />
    </div>
  );
}

function PasswordModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const notify = useNotify();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (notify(changeOwnPassword(current, next), "Password changed")) {
      setCurrent("");
      setNext("");
      onClose();
    }
  };
  return (
    <Modal open={open} onClose={onClose} title="Change your password" size="sm">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Current password">
          <Input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
        </Field>
        <Field label="New password" hint="At least 6 characters">
          <Input type="password" value={next} onChange={(e) => setNext(e.target.value)} required />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">Save password</Button>
        </div>
      </form>
    </Modal>
  );
}
