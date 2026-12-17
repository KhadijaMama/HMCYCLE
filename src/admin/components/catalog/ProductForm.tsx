"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Trash2 } from "lucide-react";
import { saveProduct, type ProductInput } from "@/commerce/actions";
import { PRODUCT_STATUS } from "@/commerce/labels";
import { useCommerce } from "@/commerce/store";
import type { Gender, Product, ProductSpecs, ProductStatus } from "@/commerce/types";
import {
  Button,
  Card,
  Checkbox,
  Field,
  Input,
  Select,
  Textarea,
  numberInput,
  useNotify,
} from "@/admin/ui";

const SPEC_FIELDS: { key: keyof ProductSpecs; label: string; placeholder: string }[] = [
  { key: "wheelSize", label: "Wheel size", placeholder: '27.5"' },
  { key: "frameSize", label: "Frame size", placeholder: 'M (17")' },
  { key: "frameMaterial", label: "Frame material", placeholder: "Alloy" },
  { key: "gears", label: "Gears", placeholder: "21 speed" },
  { key: "brakeType", label: "Brakes", placeholder: "Disc" },
  { key: "suspension", label: "Suspension", placeholder: "Front" },
  { key: "color", label: "Colour", placeholder: "Matte Black" },
  { key: "weightKg", label: "Weight (kg)", placeholder: "14" },
];

const GENDERS: { value: Gender; label: string }[] = [
  { value: "UNISEX", label: "Unisex" },
  { value: "MEN", label: "Men" },
  { value: "WOMEN", label: "Women" },
  { value: "BOYS", label: "Boys" },
  { value: "GIRLS", label: "Girls" },
];

const GST_RATES = [0, 5, 12, 18, 28];

function emptyInput(categoryId: string, brandId: string, lowStock: number): ProductInput {
  return {
    name: "",
    sku: "",
    barcode: "",
    categoryId,
    brandId,
    description: "",
    price: 0,
    mrp: 0,
    costPrice: 0,
    taxRate: 12,
    images: [],
    specs: {
      wheelSize: "",
      frameSize: "",
      frameMaterial: "",
      gears: "",
      brakeType: "",
      suspension: "",
      color: "",
      weightKg: "",
    },
    ageMin: null,
    ageMax: null,
    gender: "UNISEX",
    featured: false,
    isNew: true,
    topRated: false,
    budget: false,
    lowStockThreshold: lowStock,
    warrantyMonths: 12,
    status: "ACTIVE",
  };
}

function fromProduct(p: Product): ProductInput {
  const input: ProductInput & Partial<Pick<Product, "id" | "createdAt" | "updatedAt">> = {
    ...p,
    images: [...p.images],
    specs: { ...p.specs },
  };
  delete input.id;
  delete input.createdAt;
  delete input.updatedAt;
  return input;
}

function optionalNumber(value: string) {
  if (value.trim() === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function ProductForm({ product }: { product?: Product }) {
  const state = useCommerce();
  const router = useRouter();
  const notify = useNotify();
  const [form, setForm] = useState<ProductInput>(() =>
    product
      ? fromProduct(product)
      : emptyInput(state.categories[0]?.id ?? "", state.brands[0]?.id ?? "", state.settings.lowStockDefault),
  );
  const [newImage, setNewImage] = useState("");

  const set = <K extends keyof ProductInput>(key: K, value: ProductInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));
  const setSpec = (key: keyof ProductSpecs, value: string) =>
    setForm((f) => ({ ...f, specs: { ...f.specs, [key]: value } }));

  const categoryOptions = useMemo(() => {
    const parents = state.categories
      .filter((c) => !c.parentId)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const out: { id: string; label: string }[] = [];
    for (const parent of parents) {
      out.push({ id: parent.id, label: parent.name });
      state.categories
        .filter((c) => c.parentId === parent.id)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .forEach((child) => out.push({ id: child.id, label: `${parent.name} › ${child.name}` }));
    }
    // Children whose parent is missing still need to be selectable.
    state.categories
      .filter((c) => c.parentId && !state.categories.some((p) => p.id === c.parentId))
      .forEach((c) => out.push({ id: c.id, label: c.name }));
    return out;
  }, [state.categories]);

  const margin = form.price > 0 ? Math.round(((form.price - form.costPrice) / form.price) * 100) : 0;
  const discount = form.mrp > form.price && form.mrp > 0 ? Math.round(((form.mrp - form.price) / form.mrp) * 100) : 0;

  const addImage = () => {
    const url = newImage.trim();
    if (!url) return;
    set("images", [...form.images, url]);
    setNewImage("");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const input: ProductInput = { ...form, mrp: form.mrp || form.price };
    const result = saveProduct(input, product?.id);
    if (notify(result, product ? "Product updated" : "Product added") && result.ok && !product) {
      router.push(`/admin/products/${result.data.id}`);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Card title="Basic details">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Product name" required className="sm:col-span-2">
              <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder='HM Thunder MTB 27.5"' required />
            </Field>
            <Field label="SKU" required hint="Unique stock code, e.g. HMC-MTB-120">
              <Input value={form.sku} onChange={(e) => set("sku", e.target.value)} required />
            </Field>
            <Field label="Barcode">
              <Input value={form.barcode} onChange={(e) => set("barcode", e.target.value)} />
            </Field>
            <Field label="Category" required>
              <Select value={form.categoryId} onChange={(e) => set("categoryId", e.target.value)} required>
                <option value="" disabled>Choose a category</option>
                {categoryOptions.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </Select>
            </Field>
            <Field label="Brand" required>
              <Select value={form.brandId} onChange={(e) => set("brandId", e.target.value)} required>
                <option value="" disabled>Choose a brand</option>
                {state.brands.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Description" className="sm:col-span-2">
              <Textarea rows={4} value={form.description} onChange={(e) => set("description", e.target.value)} />
            </Field>
          </div>
        </Card>

        <Card title="Pricing">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Selling price (₹)" required hint="GST included">
              <Input type="number" min={0} value={form.price || ""} onChange={(e) => set("price", numberInput(e.target.value))} required />
            </Field>
            <Field label="MRP (₹)" hint="Shown struck through">
              <Input type="number" min={0} value={form.mrp || ""} onChange={(e) => set("mrp", numberInput(e.target.value))} />
            </Field>
            <Field label="Cost price (₹)" hint="For margin reports">
              <Input type="number" min={0} value={form.costPrice || ""} onChange={(e) => set("costPrice", numberInput(e.target.value))} />
            </Field>
            <Field label="GST %">
              <Select value={form.taxRate} onChange={(e) => set("taxRate", numberInput(e.target.value))}>
                {GST_RATES.map((r) => (
                  <option key={r} value={r}>{r}%</option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="mt-4 flex flex-wrap gap-3 text-sm">
            <span className="rounded-lg bg-zinc-50 px-3 py-1.5 text-zinc-600">
              Margin: <strong className={margin < 0 ? "text-red-600" : "text-zinc-900"}>{margin}%</strong>
            </span>
            <span className="rounded-lg bg-zinc-50 px-3 py-1.5 text-zinc-600">
              Discount on MRP: <strong className="text-zinc-900">{discount}%</strong>
            </span>
          </div>
        </Card>

        <Card title="Images">
          {form.images.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {form.images.map((url, i) => (
                <div key={`${url}-${i}`} className="group relative aspect-square overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" className="h-full w-full object-cover" />
                  {i === 0 && <span className="absolute left-1.5 top-1.5 rounded bg-zinc-900 px-1.5 py-0.5 text-[10px] font-semibold text-white">Main</span>}
                  <button
                    type="button"
                    onClick={() => set("images", form.images.filter((_, j) => j !== i))}
                    className="absolute right-1.5 top-1.5 rounded-md bg-white/90 p-1 text-red-600 shadow-sm hover:bg-white"
                    aria-label="Remove image"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-zinc-500">No images yet. The first image is shown on the shop.</p>
          )}
          <div className="mt-4 flex gap-2">
            <Input
              value={newImage}
              onChange={(e) => setNewImage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addImage();
                }
              }}
              placeholder="Paste image URL (https://…)"
            />
            <Button variant="secondary" onClick={addImage}>
              <ImagePlus className="h-4 w-4" /> Add
            </Button>
          </div>
        </Card>

        <Card title="Specifications">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SPEC_FIELDS.map((f) => (
              <Field key={f.key} label={f.label}>
                <Input value={form.specs[f.key]} onChange={(e) => setSpec(f.key, e.target.value)} placeholder={f.placeholder} />
              </Field>
            ))}
          </div>
        </Card>
      </div>

      <div className="space-y-6">
        <Card title="Status">
          <Field label="Visibility">
            <Select value={form.status} onChange={(e) => set("status", e.target.value as ProductStatus)}>
              {(Object.keys(PRODUCT_STATUS) as ProductStatus[]).map((s) => (
                <option key={s} value={s}>{PRODUCT_STATUS[s].label}</option>
              ))}
            </Select>
          </Field>
          <p className="mt-2 text-xs text-zinc-500">Only active products can be sold online or in the shop.</p>
        </Card>

        <Card title="Audience">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Min age">
              <Input type="number" min={0} value={form.ageMin ?? ""} onChange={(e) => set("ageMin", optionalNumber(e.target.value))} />
            </Field>
            <Field label="Max age">
              <Input type="number" min={0} value={form.ageMax ?? ""} onChange={(e) => set("ageMax", optionalNumber(e.target.value))} />
            </Field>
            <Field label="For" className="col-span-2">
              <Select value={form.gender} onChange={(e) => set("gender", e.target.value as Gender)}>
                {GENDERS.map((g) => (
                  <option key={g.value} value={g.value}>{g.label}</option>
                ))}
              </Select>
            </Field>
          </div>
        </Card>

        <Card title="Labels on the shop">
          <div className="space-y-3">
            <Checkbox label="Featured" checked={form.featured} onChange={(v) => set("featured", v)} />
            <Checkbox label="New arrival" checked={form.isNew} onChange={(v) => set("isNew", v)} />
            <Checkbox label="Top rated" checked={form.topRated} onChange={(v) => set("topRated", v)} />
            <Checkbox label="Budget pick" checked={form.budget} onChange={(v) => set("budget", v)} />
          </div>
        </Card>

        <Card title="Inventory settings">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Low stock alert at" hint="Total units">
              <Input type="number" min={0} value={form.lowStockThreshold} onChange={(e) => set("lowStockThreshold", numberInput(e.target.value))} />
            </Field>
            <Field label="Warranty (months)">
              <Input type="number" min={0} value={form.warrantyMonths} onChange={(e) => set("warrantyMonths", numberInput(e.target.value))} />
            </Field>
          </div>
          {!product && (
            <p className="mt-3 text-xs text-zinc-500">
              New products start with 0 stock. Add stock from the Stock screen after saving.
            </p>
          )}
        </Card>

        <div className="flex gap-2 lg:sticky lg:top-20">
          <Button variant="secondary" className="flex-1" onClick={() => router.push("/admin/products")}>
            Cancel
          </Button>
          <Button type="submit" className="flex-1">
            {product ? "Save changes" : "Add product"}
          </Button>
        </div>
      </div>
    </form>
  );
}
