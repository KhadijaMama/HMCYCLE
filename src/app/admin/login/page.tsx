"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bike, ShieldCheck } from "lucide-react";
import { staffLogin } from "@/commerce/actions";
import { useStaffSession } from "@/admin/session";

const DEMO_ACCOUNTS = [
  { label: "Super Admin", email: "superadmin@hmcycle.com", password: "super123", note: "Everything, incl. staff & settings" },
  { label: "Admin", email: "admin@hmcycle.com", password: "admin123", note: "All store modules" },
  { label: "Store Manager", email: "store@hmcycle.com", password: "store123", note: "POS & stock, Adajan Showroom only" },
  { label: "Warehouse", email: "warehouse@hmcycle.com", password: "warehouse123", note: "Stock, orders & deliveries" },
];

export default function AdminLoginPage() {
  const router = useRouter();
  const { hydrated, staff } = useStaffSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (hydrated && staff) router.replace("/admin");
  }, [hydrated, staff, router]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = staffLogin(email, password);
    if (!result.ok) setError(result.error);
    else router.replace("/admin");
  };

  return (
    <div className="admin-shell flex min-h-screen items-center justify-center bg-zinc-100 px-4 py-10 text-zinc-900">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm md:grid-cols-2">
        <div className="p-8 sm:p-10">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-zinc-950 text-lime-400">
              <Bike className="h-6 w-6" />
            </div>
            <div>
              <p className="font-bold">HM Cycle</p>
              <p className="text-xs text-zinc-500">Admin & Super Admin</p>
            </div>
          </div>
          <h1 className="mt-8 text-2xl font-bold">Sign in</h1>
          <p className="mt-1 text-sm text-zinc-500">Manage products, stock, orders, deliveries and shop sales.</p>

          {error && <div className="mt-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-zinc-700">Email</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username"
                className="w-full rounded-lg border border-zinc-200 px-3 py-2.5 text-sm outline-none focus:border-zinc-900" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-zinc-700">Password</span>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password"
                className="w-full rounded-lg border border-zinc-200 px-3 py-2.5 text-sm outline-none focus:border-zinc-900" />
            </label>
            <button type="submit" className="w-full rounded-lg bg-zinc-900 py-2.5 text-sm font-semibold text-white hover:bg-zinc-700">
              Sign in
            </button>
          </form>
        </div>

        <div className="border-t border-zinc-200 bg-zinc-50 p-8 sm:p-10 md:border-l md:border-t-0">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <ShieldCheck className="h-4 w-4 text-lime-600" /> Sample accounts
          </div>
          <p className="mt-1 text-xs text-zinc-500">Click one to fill the form. Each role sees different modules.</p>
          <div className="mt-4 space-y-2">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.email}
                type="button"
                onClick={() => {
                  setEmail(account.email);
                  setPassword(account.password);
                  setError("");
                }}
                className="w-full rounded-lg border border-zinc-200 bg-white px-4 py-3 text-left transition hover:border-zinc-900"
              >
                <p className="text-sm font-semibold">{account.label}</p>
                <p className="text-xs text-zinc-500">{account.email} · {account.password}</p>
                <p className="mt-0.5 text-xs text-zinc-400">{account.note}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
