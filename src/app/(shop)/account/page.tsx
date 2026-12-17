"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { LogOut, MapPin, Package, Pencil, Plus, Trash2, User } from "lucide-react";
import {
  changeCustomerPassword,
  customerLogin,
  customerLogout,
  customerRegister,
  deleteCustomerAddress,
  saveCustomerAddress,
  updateCustomerProfile,
} from "@/commerce/actions";
import type { Customer, SavedAddress } from "@/commerce/types";
import { OrderCard } from "@/components/account/OrderTracking";
import { inputClass } from "@/components/account/styles";
import { useCustomer } from "@/components/account/useCustomer";
import { cn } from "@/lib/utils";


function Message({ text, kind }: { text: string; kind: "error" | "success" }) {
  if (!text) return null;
  return (
    <p className={cn("rounded-xl p-3 text-sm", kind === "error" ? "bg-red-500/10 text-red-300" : "bg-accent-dim text-accent")}>
      {text}
    </p>
  );
}

export default function AccountPage() {
  const { hydrated, customer } = useCustomer();

  if (!hydrated) {
    return <div className="min-h-[60vh] pt-8 sm:pt-12 text-center text-sm text-white/40">Loading…</div>;
  }
  return customer ? <AccountDashboard customer={customer} /> : <AuthForms />;
}

/* ------------------------------------------------------------------ */
/* Sign in / register                                                  */
/* ------------------------------------------------------------------ */

function AuthForms() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = mode === "login" ? customerLogin(form.email, form.password) : customerRegister(form);
    setError(result.ok ? "" : result.error);
  };

  return (
    <div className="mx-auto max-w-md px-5 pb-24 pt-8 sm:pt-12">
      <p className="text-xs uppercase tracking-[0.35em] text-accent">My account</p>
      <h1 className="mt-3 text-4xl font-semibold text-white">{mode === "login" ? "WELCOME BACK" : "JOIN THE RIDE"}</h1>
      <p className="mt-3 text-sm text-white/55">
        {mode === "login" ? "Sign in to see your orders and track deliveries." : "Create an account to save addresses and track every order."}
      </p>

      <div className="mt-8 grid grid-cols-2 rounded-full border border-white/10 p-1 text-xs font-semibold uppercase tracking-[0.2em]">
        {(["login", "register"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMode(m);
              setError("");
            }}
            className={cn("rounded-full py-2.5", mode === m ? "bg-accent text-black" : "text-white/60")}
          >
            {m === "login" ? "Sign in" : "Register"}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="mt-6 space-y-4">
        {mode === "register" && (
          <>
            <input required placeholder="Full name" value={form.name} onChange={set("name")} className={inputClass} />
            <input required placeholder="Mobile number (10 digits)" inputMode="numeric" value={form.phone} onChange={set("phone")} className={inputClass} />
          </>
        )}
        <input required type="email" placeholder="Email address" autoComplete="username" value={form.email} onChange={set("email")} className={inputClass} />
        <input required type="password" placeholder="Password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={form.password} onChange={set("password")} className={inputClass} />
        <Message text={error} kind="error" />
        <button type="submit" className="w-full rounded-full bg-accent py-3.5 text-xs font-bold uppercase tracking-[0.2em] text-black">
          {mode === "login" ? "Sign in" : "Create account"}
        </button>
      </form>

      {mode === "login" && (
        <button
          type="button"
          onClick={() => setForm((f) => ({ ...f, email: "customer@hmcycle.com", password: "customer123" }))}
          className="mt-6 w-full rounded-2xl border border-dashed border-white/15 p-4 text-left text-xs text-white/50 hover:border-accent/40"
        >
          <span className="font-semibold text-white/80">Sample customer:</span> customer@hmcycle.com / customer123
          <span className="block text-white/35">Click to fill. This account already has orders to track.</span>
        </button>
      )}

      <p className="mt-6 text-center text-sm text-white/50">
        Ordered as a guest?{" "}
        <Link href="/track-order" className="text-accent hover:underline">Track your order</Link>
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Signed in                                                           */
/* ------------------------------------------------------------------ */

type Tab = "orders" | "profile" | "addresses";

function AccountDashboard({ customer }: { customer: Customer }) {
  const { state } = useCustomer();
  const [tab, setTab] = useState<Tab>("orders");
  const orders = useMemo(
    () => state.orders.filter((o) => o.customerId === customer.id),
    [state.orders, customer.id],
  );
  const active = orders.filter((o) => !["DELIVERED", "CANCELLED", "RETURNED"].includes(o.status)).length;

  const tabs: { value: Tab; label: string; icon: typeof Package }[] = [
    { value: "orders", label: "Orders", icon: Package },
    { value: "profile", label: "Profile", icon: User },
    { value: "addresses", label: "Addresses", icon: MapPin },
  ];

  return (
    <div className="mx-auto max-w-5xl px-5 pb-24 pt-8 sm:pt-12 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.35em] text-accent">My account</p>
          <h1 className="mt-3 text-4xl font-semibold text-white">HI, {customer.name.split(" ")[0].toUpperCase()}</h1>
          <p className="mt-2 text-sm text-white/50">
            {orders.length} orders · {active} on the way
          </p>
        </div>
        <button
          type="button"
          onClick={customerLogout}
          className="inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-white/70 hover:border-accent hover:text-accent"
        >
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>

      <div className="mt-8 flex gap-2 overflow-x-auto">
        {tabs.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-full border px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.2em]",
              tab === value ? "border-accent bg-accent text-black" : "border-white/15 text-white/60 hover:text-white",
            )}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {tab === "orders" &&
          (orders.length === 0 ? (
            <div className="rounded-3xl border border-white/10 bg-surface p-10 text-center">
              <p className="text-white">No orders yet</p>
              <Link href="/collections/all-bicycles" className="mt-4 inline-block rounded-full bg-accent px-8 py-3 text-xs font-bold uppercase tracking-[0.2em] text-black">
                Start shopping
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((order) => (
                <OrderCard key={order.id} order={order} href={`/account/orders/${order.id}`} />
              ))}
            </div>
          ))}
        {tab === "profile" && <ProfileForm customer={customer} />}
        {tab === "addresses" && <Addresses customer={customer} />}
      </div>
    </div>
  );
}

function ProfileForm({ customer }: { customer: Customer }) {
  const [name, setName] = useState(customer.name);
  const [phone, setPhone] = useState(customer.phone);
  const [profileMsg, setProfileMsg] = useState<{ text: string; kind: "error" | "success" }>({ text: "", kind: "success" });
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [passMsg, setPassMsg] = useState<{ text: string; kind: "error" | "success" }>({ text: "", kind: "success" });

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const r = updateCustomerProfile({ name, phone });
          setProfileMsg(r.ok ? { text: "Profile saved", kind: "success" } : { text: r.error, kind: "error" });
        }}
        className="space-y-4 rounded-3xl border border-white/10 bg-surface p-6"
      >
        <h2 className="text-lg font-semibold text-white">Your details</h2>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className={inputClass} />
        <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile number" className={inputClass} />
        <input value={customer.email} disabled className={cn(inputClass, "opacity-50")} />
        <Message {...profileMsg} />
        <button type="submit" className="rounded-full bg-accent px-6 py-3 text-xs font-bold uppercase tracking-[0.2em] text-black">Save</button>
      </form>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const r = changeCustomerPassword(current, next);
          setPassMsg(r.ok ? { text: "Password changed", kind: "success" } : { text: r.error, kind: "error" });
          if (r.ok) {
            setCurrent("");
            setNext("");
          }
        }}
        className="space-y-4 rounded-3xl border border-white/10 bg-surface p-6"
      >
        <h2 className="text-lg font-semibold text-white">Change password</h2>
        <input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} placeholder="Current password" className={inputClass} required />
        <input type="password" value={next} onChange={(e) => setNext(e.target.value)} placeholder="New password (min 6)" className={inputClass} required />
        <Message {...passMsg} />
        <button type="submit" className="rounded-full border border-white/20 px-6 py-3 text-xs font-bold uppercase tracking-[0.2em] text-white hover:border-accent hover:text-accent">
          Update password
        </button>
      </form>
    </div>
  );
}

const EMPTY_ADDRESS: Omit<SavedAddress, "id"> = {
  label: "Home",
  isDefault: false,
  name: "",
  phone: "",
  line1: "",
  city: "",
  state: "",
  pincode: "",
};

function Addresses({ customer }: { customer: Customer }) {
  const [editing, setEditing] = useState<{ id?: string; data: Omit<SavedAddress, "id"> } | null>(null);
  const [error, setError] = useState("");

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const r = saveCustomerAddress(editing.data, editing.id);
    if (r.ok) {
      setEditing(null);
      setError("");
    } else setError(r.error);
  };
  const set = (key: keyof Omit<SavedAddress, "id">) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setEditing((cur) => (cur ? { ...cur, data: { ...cur.data, [key]: e.target.value } } : cur));

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {customer.addresses.map((a) => (
          <div key={a.id} className="rounded-3xl border border-white/10 bg-surface p-6 text-sm">
            <div className="flex items-center gap-2">
              <p className="font-semibold text-white">{a.label}</p>
              {a.isDefault && <span className="rounded-full bg-accent-dim px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent">Default</span>}
            </div>
            <p className="mt-2 text-white/80">{a.name} · {a.phone}</p>
            <p className="mt-1 text-white/55">{a.line1}, {a.city}, {a.state} {a.pincode}</p>
            <div className="mt-4 flex gap-4 text-xs">
              <button type="button" onClick={() => setEditing({ id: a.id, data: { ...a } })} className="inline-flex items-center gap-1 text-white/60 hover:text-accent">
                <Pencil className="h-3.5 w-3.5" /> Edit
              </button>
              <button type="button" onClick={() => deleteCustomerAddress(a.id)} className="inline-flex items-center gap-1 text-white/60 hover:text-red-300">
                <Trash2 className="h-3.5 w-3.5" /> Remove
              </button>
            </div>
          </div>
        ))}
        {!editing && (
          <button
            type="button"
            onClick={() => setEditing({ data: { ...EMPTY_ADDRESS, name: customer.name, phone: customer.phone } })}
            className="flex min-h-36 flex-col items-center justify-center gap-2 rounded-3xl border border-dashed border-white/15 text-sm text-white/60 hover:border-accent/40 hover:text-accent"
          >
            <Plus className="h-5 w-5" /> Add address
          </button>
        )}
      </div>

      {editing && (
        <form onSubmit={save} className="space-y-4 rounded-3xl border border-accent/30 bg-surface p-6">
          <h2 className="text-lg font-semibold text-white">{editing.id ? "Edit address" : "New address"}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <input value={editing.data.label} onChange={set("label")} placeholder="Label (Home, Office)" className={inputClass} />
            <input value={editing.data.name} onChange={set("name")} placeholder="Full name" className={inputClass} />
            <input value={editing.data.phone} onChange={set("phone")} placeholder="Mobile number" className={inputClass} />
            <input value={editing.data.pincode} onChange={set("pincode")} placeholder="Pincode" className={inputClass} />
            <input value={editing.data.line1} onChange={set("line1")} placeholder="House, street, area" className={cn(inputClass, "sm:col-span-2")} />
            <input value={editing.data.city} onChange={set("city")} placeholder="City" className={inputClass} />
            <input value={editing.data.state} onChange={set("state")} placeholder="State" className={inputClass} />
          </div>
          <label className="flex items-center gap-2 text-sm text-white/70">
            <input
              type="checkbox"
              checked={editing.data.isDefault}
              onChange={(e) => setEditing((cur) => (cur ? { ...cur, data: { ...cur.data, isDefault: e.target.checked } } : cur))}
            />
            Use as default address
          </label>
          <Message text={error} kind="error" />
          <div className="flex gap-3">
            <button type="submit" className="rounded-full bg-accent px-6 py-3 text-xs font-bold uppercase tracking-[0.2em] text-black">Save address</button>
            <button type="button" onClick={() => { setEditing(null); setError(""); }} className="rounded-full border border-white/15 px-6 py-3 text-xs font-bold uppercase tracking-[0.2em] text-white/70">
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
