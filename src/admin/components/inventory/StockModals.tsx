"use client";

import { useMemo, useState } from "react";
import { adjustStock, receiveStock, transferStock } from "@/commerce/actions";
import { useCommerce } from "@/commerce/store";
import { stockAt } from "@/commerce/ops";
import { useStaffSession } from "@/admin/session";
import { Button, Field, Input, Modal, Select, Textarea, numberInput, useNotify } from "@/admin/ui";

export type StockModalMode = "receive" | "transfer" | "adjust";

export type StockModalRequest = {
  mode: StockModalMode;
  productId?: string;
  floorId?: string;
};

const ADJUST_REASONS = ["Physical count", "Damaged", "Lost", "Found", "Other"];

const TITLES: Record<StockModalMode, string> = {
  receive: "Receive stock",
  transfer: "Transfer stock",
  adjust: "Adjust stock",
};

/** One modal for receiving, transferring and adjusting stock. */
export function StockModal({
  request,
  onClose,
}: {
  request: StockModalRequest | null;
  onClose: () => void;
}) {
  if (!request) return null;
  // A fresh body per request so the form starts from the request's values.
  return <StockModalBody key={JSON.stringify(request)} request={request} onClose={onClose} />;
}

function StockModalBody({
  request,
  onClose,
}: {
  request: StockModalRequest;
  onClose: () => void;
}) {
  const state = useCommerce();
  const notify = useNotify();
  const { locationIds } = useStaffSession();

  const [productId, setProductId] = useState(request.productId ?? "");
  const [floorId, setFloorId] = useState(request.floorId ?? "");
  const [toFloorId, setToFloorId] = useState("");
  const [qty, setQty] = useState("");
  const [ref, setRef] = useState("");
  const [note, setNote] = useState("");
  const [reason, setReason] = useState(ADJUST_REASONS[0]);

  const products = useMemo(
    () => [...state.products].filter((p) => p.status !== "ARCHIVED").sort((a, b) => a.name.localeCompare(b.name)),
    [state.products],
  );

  /** Floors grouped by location, as "Location · Floor". */
  const floorOptions = useMemo(() => {
    return state.locations
      .filter((l) => l.active)
      .flatMap((l) =>
        state.floors
          .filter((f) => f.locationId === l.id && f.active)
          .map((f) => ({ id: f.id, locationId: l.id, label: `${l.name} · ${f.name}` })),
      );
  }, [state.locations, state.floors]);

  const myFloors = floorOptions.filter((f) => locationIds.includes(f.locationId));

  const mode = request.mode;
  const available = productId && floorId ? stockAt(state, productId, floorId) : null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = numberInput(qty);
    if (mode === "receive") {
      if (notify(receiveStock({ productId, floorId, qty: amount, ref: ref.trim(), note: note.trim() }), `Received ${amount} units`)) onClose();
    } else if (mode === "transfer") {
      if (notify(transferStock({ productId, fromFloorId: floorId, toFloorId, qty: amount, note: note.trim() }), `Moved ${amount} units`)) onClose();
    } else {
      const fullReason = note.trim() ? `${reason}: ${note.trim()}` : reason;
      if (notify(adjustStock({ productId, floorId, newQty: amount, reason: fullReason }), "Stock count updated")) onClose();
    }
  };

  const floorPicker = (label: string, value: string, onChange: (v: string) => void, options: typeof floorOptions, exclude?: string) => (
    <Field label={label} required>
      <Select value={value} onChange={(e) => onChange(e.target.value)} required>
        <option value="">Choose location and floor</option>
        {options
          .filter((f) => f.id !== exclude)
          .map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
              {productId ? ` (${stockAt(state, productId, f.id)} in stock)` : ""}
            </option>
          ))}
      </Select>
    </Field>
  );

  return (
    <Modal open onClose={onClose} title={TITLES[mode]}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Product" required>
          <Select value={productId} onChange={(e) => setProductId(e.target.value)} required>
            <option value="">Choose a product</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.sku})
              </option>
            ))}
          </Select>
        </Field>

        {mode === "receive" && (
          <>
            {floorPicker("Receive into", floorId, setFloorId, myFloors)}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Quantity" required>
                <Input type="number" min={1} step={1} value={qty} onChange={(e) => setQty(e.target.value)} required />
              </Field>
              <Field label="Supplier / PO reference">
                <Input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="PO-2026-0412" />
              </Field>
            </div>
            <Field label="Note">
              <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Supplier name, invoice number…" />
            </Field>
          </>
        )}

        {mode === "transfer" && (
          <>
            {floorPicker("From", floorId, setFloorId, myFloors)}
            {available !== null && <p className="-mt-2 text-xs text-zinc-500">{available} units available here</p>}
            {floorPicker("To", toFloorId, setToFloorId, floorOptions, floorId)}
            <Field label="Quantity" required>
              <Input type="number" min={1} max={available ?? undefined} step={1} value={qty} onChange={(e) => setQty(e.target.value)} required />
            </Field>
            <Field label="Note">
              <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Why the stock is moving" />
            </Field>
          </>
        )}

        {mode === "adjust" && (
          <>
            {floorPicker("Location and floor", floorId, setFloorId, myFloors)}
            {available !== null && (
              <div className="rounded-lg bg-zinc-50 px-3 py-2 text-sm text-zinc-700">
                System stock: <strong>{available}</strong> units
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Actual count" hint="Units physically there now" required>
                <Input type="number" min={0} step={1} value={qty} onChange={(e) => setQty(e.target.value)} required />
              </Field>
              <Field label="Reason" required>
                <Select value={reason} onChange={(e) => setReason(e.target.value)}>
                  {ADJUST_REASONS.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </Select>
              </Field>
            </div>
            {available !== null && qty !== "" && (
              <p className="text-xs text-zinc-500">
                Change: {numberInput(qty) - available > 0 ? "+" : ""}
                {numberInput(qty) - available} units
              </p>
            )}
            <Field label="Note">
              <Textarea value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
          </>
        )}

        {myFloors.length === 0 && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            You are not assigned to any active location, so you cannot change stock.
          </p>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={myFloors.length === 0}>
            {TITLES[mode]}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
