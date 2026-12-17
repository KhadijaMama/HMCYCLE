/** Winding road from uphill (top) to downhill (bottom) — viewBox 0 0 1000 1000 */
export const ROAD_PATH_D =
  "M 500 60 C 380 120, 620 180, 480 260 S 320 380, 540 460 S 720 560, 460 660 S 280 780, 500 860 S 680 920, 500 960";

export type PathPoint = {
  x: number;
  y: number;
  angle: number;
  scale: number;
};

export function getPointOnPath(
  pathEl: SVGPathElement | null,
  t: number,
): PathPoint | null {
  if (!pathEl) return null;

  const length = pathEl.getTotalLength();
  const clamped = Math.min(Math.max(t, 0), 1);
  const at = clamped * length;
  const point = pathEl.getPointAtLength(at);
  const ahead = pathEl.getPointAtLength(Math.min(at + 4, length));
  const angle =
    (Math.atan2(ahead.y - point.y, ahead.x - point.x) * 180) / Math.PI;

  // Uphill (top) = smaller, downhill (bottom) = larger
  const scale = 0.38 + clamped * 0.72;

  return { x: point.x, y: point.y, angle, scale };
}

export function getOffsetFromPath(
  pathEl: SVGPathElement | null,
  t: number,
  offset: number,
  side: "left" | "right",
): PathPoint | null {
  const base = getPointOnPath(pathEl, t);
  if (!base || !pathEl) return null;

  const length = pathEl.getTotalLength();
  const at = Math.min(Math.max(t, 0), 1) * length;
  const point = pathEl.getPointAtLength(at);
  const ahead = pathEl.getPointAtLength(Math.min(at + 4, length));
  const rad = Math.atan2(ahead.y - point.y, ahead.x - point.x);
  const perp = rad + (side === "left" ? -Math.PI / 2 : Math.PI / 2);

  return {
    x: point.x + Math.cos(perp) * offset,
    y: point.y + Math.sin(perp) * offset,
    angle: base.angle,
    scale: base.scale * 0.85,
  };
}
