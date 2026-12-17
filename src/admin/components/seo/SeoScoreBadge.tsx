"use client";

import { Badge } from "@/admin/ui";
import { LEVEL_BADGE, type SeoCheck } from "./score";

export function SeoScoreBadge({ check }: { check: SeoCheck }) {
  const meta = LEVEL_BADGE[check.level];
  return (
    <span title={check.issues.join("\n") || "All checks passed"}>
      <Badge tone={meta.tone}>{meta.label}</Badge>
    </span>
  );
}
