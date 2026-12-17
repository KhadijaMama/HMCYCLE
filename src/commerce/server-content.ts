/**
 * Content for server rendering (metadata, sitemap, JSON-LD).
 *
 * Sample mode: built from the seed, so search engines see the default
 * content. When the backend is connected, replace getServerState() with a
 * fetch to the backend API so edits made in the admin panel reach SEO.
 */
import { createSeedState } from "./seed";
import type { CommerceState } from "./types";

let cached: CommerceState | null = null;

export function getServerState(): CommerceState {
  if (!cached) cached = createSeedState();
  return cached;
}
