"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Globe, MapPin, Pencil, Phone, Plus, Trash2, User } from "lucide-react";
import { deleteFloor, deleteLocation, saveFloor, saveLocation, type FloorInput, type LocationInput } from "@/commerce/actions";
import { LOCATION_TYPE } from "@/commerce/labels";
import { useCommerce } from "@/commerce/store";
import type { Floor, Location, LocationType } from "@/commerce/types";
import {
  Badge,
  Button,
  Card,
  Checkbox,
  ConfirmModal,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
  Tabs,
  numberInput,
  useNotify,
} from "@/admin/ui";
import { formatPrice } from "@/lib/utils";

type Filter = "ALL" | LocationType;

const EMPTY_LOCATION: LocationInput = {
  name: "",
  code: "",
  type: "WAREHOUSE",
  address: "",
  city: "",
  phone: "",
  manager: "",
  active: true,
  allowOnline: false,
  priority: 5,
};

type Pending =
  | { kind: "location"; location: Location }
  | { kind: "floor"; floor: Floor };

export default function LocationsPage() {
  const state = useCommerce();
  const notify = useNotify();
  const [filter, setFilter] = useState<Filter>("ALL");
  const [editingLocation, setEditingLocation] = useState<{ id?: string; input: LocationInput } | null>(null);
  const [editingFloor, setEditingFloor] = useState<{ id?: string; input: FloorInput } | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Pending | null>(null);

  /** Units and cost value per floor. */
  const floorStats = useMemo(() => {
    const cost = new Map(state.products.map((p) => [p.id, p.costPrice]));
    const map = new Map<string, { units: number; value: number }>();
    for (const s of state.stock) {
      const cur = map.get(s.floorId) ?? { units: 0, value: 0 };
      cur.units += s.qty;
      cur.value += s.qty * (cost.get(s.productId) ?? 0);
      map.set(s.floorId, cur);
    }
    return map;
  }, [state.stock, state.products]);

  const counts = useMemo(() => {
    const c = { ALL: state.locations.length, WAREHOUSE: 0, GODOWN: 0, SHOP: 0 };
    state.locations.forEach((l) => c[l.type]++);
    return c;
  }, [state.locations]);

  const locations = [...state.locations]
    .filter((l) => filter === "ALL" || l.type === filter)
    .sort((a, b) => a.priority - b.priority || a.name.localeCompare(b.name));

  const confirmDelete = () => {
    if (!pendingDelete) return;
    if (pendingDelete.kind === "location") notify(deleteLocation(pendingDelete.location.id), "Location deleted");
    else notify(deleteFloor(pendingDelete.floor.id), "Floor deleted");
    setPendingDelete(null);
  };

  return (
    <>
      <PageHeader
        title="Warehouses & Floors"
        subtitle="Warehouses, godowns and shops, and the floors or zones inside each one where stock is kept"
        actions={
          <Button onClick={() => setEditingLocation({ input: { ...EMPTY_LOCATION } })}>
            <Plus className="h-4 w-4" /> Add location
          </Button>
        }
      />

      <div className="mb-5">
        <Tabs
          value={filter}
          onChange={setFilter}
          tabs={[
            { value: "ALL", label: "All", count: counts.ALL },
            { value: "WAREHOUSE", label: "Warehouses", count: counts.WAREHOUSE },
            { value: "GODOWN", label: "Godowns", count: counts.GODOWN },
            { value: "SHOP", label: "Shops", count: counts.SHOP },
          ]}
        />
      </div>

      {locations.length === 0 ? (
        <Card>
          <EmptyState title="No locations here yet" text="Add a warehouse, godown or shop to start keeping stock in it." />
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {locations.map((location) => {
            const floors = state.floors.filter((f) => f.locationId === location.id);
            const totals = floors.reduce(
              (acc, f) => {
                const s = floorStats.get(f.id);
                return { units: acc.units + (s?.units ?? 0), value: acc.value + (s?.value ?? 0) };
              },
              { units: 0, value: 0 },
            );
            return (
              <Card
                key={location.id}
                className={location.active ? "" : "opacity-70"}
                title={
                  <span className="flex flex-wrap items-center gap-2">
                    {location.name}
                    <Badge tone={LOCATION_TYPE[location.type].tone}>{LOCATION_TYPE[location.type].label}</Badge>
                    <span className="text-xs font-normal text-zinc-400">{location.code}</span>
                    {!location.active && <Badge tone="gray">Inactive</Badge>}
                  </span>
                }
                actions={
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label="Edit location"
                      onClick={() => {
                        const { id, ...input } = location;
                        setEditingLocation({ id, input });
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" aria-label="Delete location" onClick={() => setPendingDelete({ kind: "location", location })}>
                      <Trash2 className="h-3.5 w-3.5 text-red-500" />
                    </Button>
                  </div>
                }
              >
                <div className="grid gap-2 text-sm text-zinc-600 sm:grid-cols-2">
                  <p className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
                    <span>
                      {location.address || "No address"}
                      {location.city && `, ${location.city}`}
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <User className="h-4 w-4 text-zinc-400" /> {location.manager || "No manager"}
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-zinc-400" /> {location.phone || "—"}
                  </p>
                  <p className="flex items-center gap-2">
                    <Globe className="h-4 w-4 text-zinc-400" />
                    {location.allowOnline ? (
                      <span>
                        Online orders <Badge tone="green">On</Badge> <span className="text-xs text-zinc-400">priority {location.priority}</span>
                      </span>
                    ) : (
                      <span>
                        Online orders <Badge tone="gray">Off</Badge>
                      </span>
                    )}
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-lg bg-zinc-50 px-3 py-2">
                    <p className="text-xs text-zinc-500">Total units</p>
                    <p className="text-lg font-bold text-zinc-900">{totals.units.toLocaleString("en-IN")}</p>
                  </div>
                  <div className="rounded-lg bg-zinc-50 px-3 py-2">
                    <p className="text-xs text-zinc-500">Stock value (cost)</p>
                    <p className="text-lg font-bold text-zinc-900">{formatPrice(totals.value)}</p>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Floors & zones</p>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setEditingFloor({ input: { locationId: location.id, name: "", code: "", active: true } })}
                    >
                      <Plus className="h-3.5 w-3.5" /> Add floor
                    </Button>
                  </div>
                  {floors.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-zinc-200 px-3 py-4 text-center text-xs text-zinc-500">
                      No floors yet. Add one to keep stock here.
                    </p>
                  ) : (
                    <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
                      {floors.map((floor) => {
                        const s = floorStats.get(floor.id);
                        return (
                          <li key={floor.id} className="flex items-center gap-3 px-3 py-2">
                            <Link
                              href={`/admin/inventory?location=${location.id}&floor=${floor.id}`}
                              className="min-w-0 flex-1 hover:underline"
                              title="See stock on this floor"
                            >
                              <p className="truncate text-sm font-medium text-zinc-900">
                                {floor.name}
                                {!floor.active && <span className="ml-2 text-xs font-normal text-zinc-400">(inactive)</span>}
                              </p>
                              <p className="text-xs text-zinc-500">
                                Code {floor.code || "—"} · {formatPrice(s?.value ?? 0)}
                              </p>
                            </Link>
                            <span className="text-sm font-semibold tabular-nums text-zinc-900">{s?.units ?? 0}</span>
                            <span className="text-xs text-zinc-400">units</span>
                            <Button
                              size="sm"
                              variant="ghost"
                              aria-label="Edit floor"
                              onClick={() => {
                                const { id, ...input } = floor;
                                setEditingFloor({ id, input });
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button size="sm" variant="ghost" aria-label="Delete floor" onClick={() => setPendingDelete({ kind: "floor", floor })}>
                              <Trash2 className="h-3.5 w-3.5 text-red-500" />
                            </Button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  <Link href={`/admin/inventory?location=${location.id}`} className="mt-2 inline-block text-xs font-medium text-zinc-600 hover:text-zinc-900">
                    See all stock at {location.name} →
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {editingLocation && (
        <LocationModal
          id={editingLocation.id}
          initial={editingLocation.input}
          onClose={() => setEditingLocation(null)}
        />
      )}
      {editingFloor && <FloorModal id={editingFloor.id} initial={editingFloor.input} onClose={() => setEditingFloor(null)} />}

      <ConfirmModal
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
        title={pendingDelete?.kind === "floor" ? "Delete floor?" : "Delete location?"}
        message={
          pendingDelete?.kind === "floor"
            ? `"${pendingDelete.floor.name}" will be removed. This only works if it has no stock and no stock history.`
            : `"${pendingDelete?.kind === "location" ? pendingDelete.location.name : ""}" and its floors will be removed. This only works if it has no stock and no history; otherwise mark it inactive.`
        }
      />
    </>
  );
}

function LocationModal({ id, initial, onClose }: { id?: string; initial: LocationInput; onClose: () => void }) {
  const notify = useNotify();
  const [form, setForm] = useState<LocationInput>(initial);
  const set = <K extends keyof LocationInput>(key: K, value: LocationInput[K]) => setForm((f) => ({ ...f, [key]: value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (notify(saveLocation(form, id), id ? "Location updated" : "Location added with a Ground Floor")) onClose();
  };

  return (
    <Modal open onClose={onClose} title={id ? "Edit location" : "Add location"} size="lg">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Name" required className="sm:col-span-2">
            <Input value={form.name} onChange={(e) => set("name", e.target.value)} required placeholder="Central Warehouse" />
          </Field>
          <Field label="Code" required hint="Short code, e.g. WH2">
            <Input value={form.code} onChange={(e) => set("code", e.target.value.toUpperCase())} required maxLength={6} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Type" required>
            <Select value={form.type} onChange={(e) => set("type", e.target.value as LocationType)}>
              <option value="WAREHOUSE">Warehouse</option>
              <option value="GODOWN">Godown</option>
              <option value="SHOP">Shop</option>
            </Select>
          </Field>
          <Field label="Manager">
            <Input value={form.manager} onChange={(e) => set("manager", e.target.value)} />
          </Field>
        </div>
        <Field label="Address">
          <Input value={form.address} onChange={(e) => set("address", e.target.value)} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="City">
            <Input value={form.city} onChange={(e) => set("city", e.target.value)} />
          </Field>
          <Field label="Phone">
            <Input value={form.phone} onChange={(e) => set("phone", e.target.value)} />
          </Field>
        </div>
        <div className="space-y-3 rounded-lg border border-zinc-200 p-4">
          <Checkbox
            label="Use for online orders"
            hint="Online orders are packed from here"
            checked={form.allowOnline}
            onChange={(v) => set("allowOnline", v)}
          />
          {form.allowOnline && (
            <Field label="Priority" hint="Lower number is used first when several locations have stock" className="max-w-[200px]">
              <Input type="number" min={1} value={form.priority} onChange={(e) => set("priority", numberInput(e.target.value))} />
            </Field>
          )}
          <Checkbox label="Active" hint="Inactive locations cannot receive stock or sell" checked={form.active} onChange={(v) => set("active", v)} />
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">{id ? "Save changes" : "Add location"}</Button>
        </div>
      </form>
    </Modal>
  );
}

function FloorModal({ id, initial, onClose }: { id?: string; initial: FloorInput; onClose: () => void }) {
  const notify = useNotify();
  const state = useCommerce();
  const [form, setForm] = useState<FloorInput>(initial);
  const location = state.locations.find((l) => l.id === form.locationId);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (notify(saveFloor(form, id), id ? "Floor updated" : "Floor added")) onClose();
  };

  return (
    <Modal open onClose={onClose} title={id ? "Edit floor" : `Add floor to ${location?.name ?? "location"}`} size="sm">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Name" required hint="e.g. First Floor · MTB, Zone C · Spares">
          <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        </Field>
        <Field label="Code">
          <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} maxLength={6} placeholder="F1" />
        </Field>
        <Checkbox label="Active" hint="Inactive floors are skipped for online orders and sales" checked={form.active} onChange={(v) => setForm({ ...form, active: v })} />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">{id ? "Save" : "Add floor"}</Button>
        </div>
      </form>
    </Modal>
  );
}
