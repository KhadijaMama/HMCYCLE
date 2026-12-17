"use client";

/**
 * Plain SVG/HTML charts for the overview screens (no chart library).
 * Colors: categorical slots 1 and 2 of the reference palette
 * (blue = online, orange = shop), thin marks, recessive grid, hover tooltip.
 */

import { useState } from "react";
import { formatPrice } from "@/lib/utils";

export const SERIES = {
  online: "#257de0",
  shop: "#f47230",
  single: "#257de0",
};

export type DailyPoint = { day: string; online: number; shop: number; orders: number };

function shortDay(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

function niceMax(value: number) {
  if (value <= 0) return 1000;
  const pow = Math.pow(10, Math.floor(Math.log10(value)));
  const n = value / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * pow;
}

function compact(value: number) {
  if (value >= 100000) return `₹${(value / 100000).toFixed(value >= 1000000 ? 0 : 1)}L`;
  if (value >= 1000) return `₹${Math.round(value / 1000)}k`;
  return `₹${value}`;
}

export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-600">
      {items.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: item.color }} />
          {item.label}
        </span>
      ))}
    </div>
  );
}

/**
 * Stacked daily revenue bars. `show` controls which series are drawn so a
 * channel filter can hide one without repainting the other.
 */
export function DailySalesChart({
  data,
  show = { online: true, shop: true },
  height = 220,
}: {
  data: DailyPoint[];
  show?: { online: boolean; shop: boolean };
  height?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const width = 720;
  const pad = { top: 12, right: 8, bottom: 26, left: 48 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const totals = data.map((d) => (show.online ? d.online : 0) + (show.shop ? d.shop : 0));
  const max = niceMax(Math.max(0, ...totals));
  const slot = plotW / Math.max(1, data.length);
  const barW = Math.max(2, Math.min(22, slot - 4));
  const y = (v: number) => (v / max) * plotH;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const labelEvery = Math.ceil(data.length / 8);
  const hovered = hover !== null ? data[hover] : null;

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label="Revenue per day">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={width - pad.right} y1={pad.top + plotH - y(t)} y2={pad.top + plotH - y(t)} stroke="#e4e4e7" strokeWidth={1} />
            <text x={pad.left - 6} y={pad.top + plotH - y(t) + 4} textAnchor="end" fontSize={10} fill="#71717a">
              {compact(t)}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = pad.left + i * slot + (slot - barW) / 2;
          const onlineH = show.online ? y(d.online) : 0;
          const shopH = show.shop ? y(d.shop) : 0;
          const base = pad.top + plotH;
          const gap = onlineH > 0 && shopH > 0 ? 2 : 0;
          return (
            <g key={d.day}>
              {onlineH > 0 && (
                <rect x={x} y={base - onlineH} width={barW} height={onlineH} rx={Math.min(3, barW / 2)} fill={SERIES.online} opacity={hover === null || hover === i ? 1 : 0.45} />
              )}
              {shopH > 0 && (
                <rect x={x} y={base - onlineH - gap - shopH} width={barW} height={shopH} rx={Math.min(3, barW / 2)} fill={SERIES.shop} opacity={hover === null || hover === i ? 1 : 0.45} />
              )}
              {i % labelEvery === 0 && (
                <text x={x + barW / 2} y={height - 8} textAnchor="middle" fontSize={10} fill="#71717a">
                  {shortDay(d.day)}
                </text>
              )}
              <rect
                x={pad.left + i * slot}
                y={pad.top}
                width={slot}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
              />
            </g>
          );
        })}
      </svg>
      {hovered && hover !== null && (
        <div
          className="pointer-events-none absolute top-2 z-10 min-w-40 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs shadow-lg"
          style={{
            left: `${((pad.left + hover * slot + slot / 2) / width) * 100}%`,
            transform: hover > data.length / 2 ? "translateX(-105%)" : "translateX(5%)",
          }}
        >
          <p className="font-semibold text-zinc-900">{shortDay(hovered.day)}</p>
          {show.online && (
            <p className="mt-1 flex items-center justify-between gap-3 text-zinc-600">
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm" style={{ background: SERIES.online }} />Online</span>
              <span className="font-medium text-zinc-900">{formatPrice(hovered.online)}</span>
            </p>
          )}
          {show.shop && (
            <p className="flex items-center justify-between gap-3 text-zinc-600">
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm" style={{ background: SERIES.shop }} />Shop</span>
              <span className="font-medium text-zinc-900">{formatPrice(hovered.shop)}</span>
            </p>
          )}
          <p className="mt-1 border-t border-zinc-100 pt-1 text-zinc-500">{hovered.orders} orders</p>
        </div>
      )}
    </div>
  );
}

/** Ranked horizontal bars with the label and value as text beside them. */
export function BarList({
  rows,
  format = formatPrice,
  color = SERIES.single,
  empty = "No data for this period",
}: {
  rows: { label: string; value: number; hint?: string }[];
  format?: (value: number) => string;
  color?: string;
  empty?: string;
}) {
  const max = Math.max(0, ...rows.map((r) => r.value));
  if (rows.length === 0 || max === 0) return <p className="py-6 text-center text-sm text-zinc-500">{empty}</p>;
  return (
    <ul className="space-y-3">
      {rows.map((row) => (
        <li key={row.label} title={`${row.label}: ${format(row.value)}`}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate text-zinc-700">{row.label}</span>
            <span className="shrink-0 font-medium text-zinc-900">
              {format(row.value)}
              {row.hint && <span className="ml-1.5 text-xs font-normal text-zinc-500">{row.hint}</span>}
            </span>
          </div>
          <div className="h-2 rounded-full bg-zinc-100">
            <div className="h-2 rounded-full" style={{ width: `${Math.max(2, (row.value / max) * 100)}%`, background: color }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
