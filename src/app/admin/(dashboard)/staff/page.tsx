"use client";

import { useMemo, useState } from "react";
import { Lock, Pencil, Plus, ShieldCheck, Trash2, UserCog } from "lucide-react";
import { deleteStaff, saveStaff, type StaffInput } from "@/commerce/actions";
import { LOCATION_TYPE, MODULE_GROUPS, MODULES, ROLE_LABEL } from "@/commerce/labels";
import { SUPER_ADMIN_ONLY } from "@/commerce/permissions";
import { useCommerce } from "@/commerce/store";
import type { ModuleKey, Role, StaffUser } from "@/commerce/types";
import { useStaffSession } from "@/admin/session";
import {
  Badge,
  Button,
  Card,
  Checkbox,
  ConfirmModal,
  Field,
  Input,
  Modal,
  PageHeader,
  SearchInput,
  Table,
  Td,
  Th,
  formatDate,
  useNotify,
} from "@/admin/ui";
import { cn } from "@/lib/utils";

const PRESETS: { label: string; modules: ModuleKey[] }[] = [
  {
    label: "Full store admin",
    modules: (Object.keys(MODULES) as ModuleKey[]).filter((m) => !SUPER_ADMIN_ONLY.includes(m)),
  },
  { label: "Store manager (POS + stock)", modules: ["dashboard", "pos", "sales", "inventory", "customers", "orders"] },
  { label: "Warehouse (stock + deliveries)", modules: ["dashboard", "inventory", "locations", "orders", "deliveries"] },
  { label: "Delivery only", modules: ["deliveries"] },
];

const EMPTY: StaffInput = {
  name: "",
  email: "",
  phone: "",
  password: "",
  role: "ADMIN",
  modules: ["dashboard"],
  locationIds: [],
  active: true,
};

export default function StaffPage() {
  const state = useCommerce();
  const { staff: me } = useStaffSession();
  const notify = useNotify();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<StaffUser | "new" | null>(null);
  const [deleting, setDeleting] = useState<StaffUser | null>(null);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.staff.filter(
      (s) => !q || s.name.toLowerCase().includes(q) || s.email.includes(q) || s.phone.includes(q),
    );
  }, [state.staff, query]);

  const locationName = (id: string) => state.locations.find((l) => l.id === id)?.name ?? "Unknown";

  return (
    <>
      <PageHeader
        title="Admins & Staff"
        subtitle="Create admin accounts, choose which modules each person can open and which shops or warehouses they work in"
        actions={
          <Button variant="accent" onClick={() => setEditing("new")}>
            <Plus className="h-4 w-4" /> Add staff
          </Button>
        }
      />

      <div className="mb-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-lime-300 bg-lime-50 p-5">
          <div className="flex items-center gap-2 font-semibold text-zinc-900">
            <ShieldCheck className="h-4 w-4 text-lime-700" /> Super Admin
          </div>
          <p className="mt-2 text-sm text-zinc-700">
            Opens every module and every location. Only a super admin can create or remove staff, change store settings and read the activity log.
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center gap-2 font-semibold text-zinc-900">
            <UserCog className="h-4 w-4 text-zinc-500" /> Admin
          </div>
          <p className="mt-2 text-sm text-zinc-700">
            Opens only the modules you tick. If you pick locations, they can only sell from or move stock in those shops and warehouses.
          </p>
        </div>
      </div>

      <Card padded={false}>
        <div className="border-b border-zinc-100 p-4">
          <SearchInput value={query} onChange={setQuery} placeholder="Search name, email or phone" className="max-w-sm" />
        </div>
        <Table>
          <thead>
            <tr>
              <Th>Name</Th>
              <Th>Role</Th>
              <Th>Modules</Th>
              <Th>Locations</Th>
              <Th>Status</Th>
              <Th>Last sign-in</Th>
              <Th />
            </tr>
          </thead>
          <tbody>
            {list.map((s) => (
              <tr key={s.id}>
                <Td>
                  <p className="font-medium text-zinc-900">
                    {s.name}
                    {s.id === me?.id && <span className="ml-1.5 text-xs font-normal text-zinc-500">(you)</span>}
                  </p>
                  <p className="text-xs text-zinc-500">{s.email} · {s.phone || "no phone"}</p>
                </Td>
                <Td>
                  <Badge tone={s.role === "SUPER_ADMIN" ? "lime" : "gray"}>{ROLE_LABEL[s.role]}</Badge>
                </Td>
                <Td>
                  {s.role === "SUPER_ADMIN" ? (
                    "All"
                  ) : (
                    <span title={s.modules.map((m) => MODULES[m].label).join(", ")}>{s.modules.length} modules</span>
                  )}
                </Td>
                <Td className="max-w-56">
                  {s.role === "SUPER_ADMIN" || s.locationIds.length === 0 ? (
                    <span className="text-zinc-500">All locations</span>
                  ) : (
                    <span className="line-clamp-2">{s.locationIds.map(locationName).join(", ")}</span>
                  )}
                </Td>
                <Td>
                  <Badge tone={s.active ? "green" : "red"}>{s.active ? "Active" : "Disabled"}</Badge>
                </Td>
                <Td className="whitespace-nowrap text-xs text-zinc-500">{s.lastLoginAt ? formatDate(s.lastLoginAt, true) : "Never"}</Td>
                <Td>
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => setEditing(s)} aria-label={`Edit ${s.name}`}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    {s.id !== me?.id && (
                      <Button variant="ghost" size="sm" onClick={() => setDeleting(s)} aria-label={`Delete ${s.name}`}>
                        <Trash2 className="h-3.5 w-3.5 text-red-600" />
                      </Button>
                    )}
                  </div>
                </Td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr>
                <Td colSpan={7} className="py-10 text-center text-zinc-500">No staff match your search</Td>
              </tr>
            )}
          </tbody>
        </Table>
      </Card>

      {editing && (
        <StaffForm
          key={editing === "new" ? "new" : editing.id}
          staff={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}

      <ConfirmModal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Delete staff member"
        message={`Delete ${deleting?.name}? They will no longer be able to sign in. To keep their history visible, you can disable the account instead.`}
        onConfirm={() => {
          if (deleting && notify(deleteStaff(deleting.id), "Staff member deleted")) setDeleting(null);
        }}
      />
    </>
  );
}

function StaffForm({ staff, onClose }: { staff: StaffUser | null; onClose: () => void }) {
  const state = useCommerce();
  const notify = useNotify();
  const [form, setForm] = useState<StaffInput>(() =>
    staff
      ? {
          name: staff.name,
          email: staff.email,
          phone: staff.phone,
          password: "",
          role: staff.role,
          modules: staff.modules,
          locationIds: staff.locationIds,
          active: staff.active,
        }
      : EMPTY,
  );
  const set = <K extends keyof StaffInput>(key: K, value: StaffInput[K]) => setForm((f) => ({ ...f, [key]: value }));
  const isSuper = form.role === "SUPER_ADMIN";

  const toggleModule = (m: ModuleKey, on: boolean) =>
    set("modules", on ? [...new Set([...form.modules, m])] : form.modules.filter((x) => x !== m));
  const toggleLocation = (id: string, on: boolean) =>
    set("locationIds", on ? [...form.locationIds, id] : form.locationIds.filter((x) => x !== id));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: StaffInput = {
      ...form,
      modules: isSuper ? [] : form.modules.filter((m) => !SUPER_ADMIN_ONLY.includes(m)),
      locationIds: isSuper ? [] : form.locationIds,
    };
    if (notify(saveStaff(payload, staff?.id), staff ? "Staff member updated" : "Staff member created")) onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={staff ? `Edit ${staff.name}` : "Add staff member"}
      size="xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="staff-form">{staff ? "Save changes" : "Create account"}</Button>
        </>
      }
    >
      <form id="staff-form" onSubmit={submit} className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" required>
            <Input value={form.name} onChange={(e) => set("name", e.target.value)} required />
          </Field>
          <Field label="Email (used to sign in)" required>
            <Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} required />
          </Field>
          <Field label="Phone">
            <Input value={form.phone} onChange={(e) => set("phone", e.target.value)} />
          </Field>
          <Field
            label="Password"
            required={!staff}
            hint={staff ? "Leave blank to keep the current password" : "At least 6 characters"}
          >
            <Input type="password" value={form.password} onChange={(e) => set("password", e.target.value)} required={!staff} autoComplete="new-password" />
          </Field>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold text-zinc-700">Role</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {(["ADMIN", "SUPER_ADMIN"] as Role[]).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => set("role", role)}
                className={cn(
                  "rounded-lg border p-4 text-left transition",
                  form.role === role ? "border-zinc-900 ring-2 ring-zinc-900/10" : "border-zinc-200 hover:border-zinc-400",
                )}
              >
                <p className="text-sm font-semibold">{ROLE_LABEL[role]}</p>
                <p className="mt-1 text-xs text-zinc-500">
                  {role === "SUPER_ADMIN"
                    ? "Full control: every module and location, plus staff, settings and activity log."
                    : "Only the modules and locations you choose below."}
                </p>
              </button>
            ))}
          </div>
        </div>

        {!isSuper && (
          <>
            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-zinc-700">Modules this admin can open</p>
                <div className="flex flex-wrap gap-1.5">
                  {PRESETS.map((p) => (
                    <Button key={p.label} variant="secondary" size="sm" onClick={() => set("modules", p.modules)}>
                      {p.label}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="grid gap-4 rounded-lg border border-zinc-200 p-4 sm:grid-cols-2 lg:grid-cols-3">
                {MODULE_GROUPS.map((group) => {
                  const keys = (Object.keys(MODULES) as ModuleKey[]).filter((m) => MODULES[m].group === group);
                  return (
                    <div key={group}>
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">{group}</p>
                      <div className="space-y-2">
                        {keys.map((m) =>
                          SUPER_ADMIN_ONLY.includes(m) ? (
                            <p key={m} className="flex items-center gap-2 text-sm text-zinc-400" title="Only super admins can open this">
                              <Lock className="h-3.5 w-3.5" /> {MODULES[m].label}
                            </p>
                          ) : (
                            <Checkbox key={m} label={MODULES[m].label} checked={form.modules.includes(m)} onChange={(on) => toggleModule(m, on)} />
                          ),
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-1 text-xs font-semibold text-zinc-700">Locations</p>
              <p className="mb-3 text-xs text-zinc-500">Leave all unticked to allow every location.</p>
              <div className="grid gap-2 rounded-lg border border-zinc-200 p-4 sm:grid-cols-2">
                {state.locations.map((l) => (
                  <Checkbox
                    key={l.id}
                    checked={form.locationIds.includes(l.id)}
                    onChange={(on) => toggleLocation(l.id, on)}
                    label={
                      <span className="inline-flex items-center gap-2">
                        {l.name} <Badge tone={LOCATION_TYPE[l.type].tone}>{LOCATION_TYPE[l.type].label}</Badge>
                      </span>
                    }
                  />
                ))}
              </div>
            </div>
          </>
        )}

        <Checkbox
          label="Account active"
          hint="Disabled accounts cannot sign in, but their history is kept"
          checked={form.active}
          onChange={(on) => set("active", on)}
        />
      </form>
    </Modal>
  );
}
