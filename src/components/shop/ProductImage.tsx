"use client";

import { useState } from "react";
import { PRODUCT_PLACEHOLDER } from "@/lib/images";
import { cn } from "@/lib/utils";

/**
 * Product and banner image. A plain <img> so admins can use any image
 * link; if it fails to load, a placeholder is shown instead of a broken
 * image icon.
 */
export function ProductImage({
  src,
  alt,
  className,
  priority = false,
  fit = "cover",
}: {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  fit?: "cover" | "contain";
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showPlaceholder = !src || failedSrc === src;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={showPlaceholder ? PRODUCT_PLACEHOLDER : src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFailedSrc(src)}
      className={cn("h-full w-full", fit === "cover" ? "object-cover" : "object-contain", className)}
    />
  );
}
