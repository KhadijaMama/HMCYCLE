"use client";

import { useState } from "react";
import { ImageIcon, Upload } from "lucide-react";
import { useCommerce } from "@/commerce/store";
import { ILLUSTRATIONS, PHOTOS, photo, type PhotoKey } from "@/lib/images";
import { Button, Input, Modal } from "@/admin/ui";
import { ProductImage } from "@/components/shop/ProductImage";
import { cn } from "@/lib/utils";

/** Largest file accepted for in-browser upload in sample mode (kept in localStorage). */
const MAX_UPLOAD_BYTES = 400 * 1024;

/**
 * Image field: paste a URL, choose from the photo library, or upload a
 * small file. In sample mode uploads are stored in the browser; the real
 * backend should upload to storage and return a URL.
 */
export function ImagePicker({
  value,
  onChange,
  aspect = "aspect-video",
}: {
  value: string;
  onChange: (url: string) => void;
  aspect?: string;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const state = useCommerce();

  const library = [
    ...(Object.keys(PHOTOS) as PhotoKey[]).map((k) => photo(k, 1600)),
    ...Object.values(ILLUSTRATIONS),
    ...Array.from(new Set(state.products.flatMap((p) => p.images))),
  ];
  const unique = Array.from(new Set(library));

  const upload = (file: File | undefined) => {
    setError("");
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("Choose an image file");
    if (file.size > MAX_UPLOAD_BYTES)
      return setError("Image is over 400 KB. In sample mode please paste an image URL instead.");
    const reader = new FileReader();
    reader.onload = () => onChange(String(reader.result));
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-2">
      <div className={cn("relative w-full max-w-sm overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100", aspect)}>
        {value ? (
          <ProductImage src={value} alt="" />
        ) : (
          <div className="flex h-full items-center justify-center text-zinc-400">
            <ImageIcon className="h-8 w-8" />
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={value.startsWith("data:") ? "(uploaded image)" : value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://… or /products/…"
          className="min-w-0 flex-1"
        />
        <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(true)}>
          Library
        </Button>
        <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-800 hover:bg-zinc-50">
          <Upload className="h-3.5 w-3.5" /> Upload
          <input type="file" accept="image/*" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
        </label>
        {value && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange("")}>
            Remove
          </Button>
        )}
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}

      <Modal open={open} onClose={() => setOpen(false)} title="Choose an image" size="lg">
        <div className="grid max-h-[60vh] grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4">
          {unique.map((src) => (
            <button
              key={src}
              type="button"
              onClick={() => {
                onChange(src);
                setOpen(false);
              }}
              className={cn(
                "aspect-square overflow-hidden rounded-lg border-2 bg-zinc-100",
                src === value ? "border-zinc-900" : "border-transparent hover:border-zinc-400",
              )}
            >
              <ProductImage src={src} alt="" />
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
}
