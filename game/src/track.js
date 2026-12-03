// Track geometry: a closed centerline sampled from Catmull-Rom waypoints, plus
// distance queries for off-track detection, lap progress and AI targeting.
import { WAYPOINTS, TRACK_WIDTH, COLORS } from './config.js';

const SUB = 10;
const N = WAYPOINTS.length;

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  const x =
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
  const y =
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
  return { x, y };
}

/** Dense centerline samples, one full loop. */
export const points = [];
for (let i = 0; i < N; i++) {
  const p0 = WAYPOINTS[(i - 1 + N) % N];
  const p1 = WAYPOINTS[i];
  const p2 = WAYPOINTS[(i + 1) % N];
  const p3 = WAYPOINTS[(i + 2) % N];
  for (let j = 0; j < SUB; j++) points.push(catmull(p0, p1, p2, p3, j / SUB));
}

/** Distance from the first sample to each sample. */
const cum = [0];
for (let i = 1; i < points.length; i++) {
  cum[i] = cum[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
}

/** Segments of the closed loop, with their start distance along the lap. */
export const segments = [];
for (let i = 0; i < points.length; i++) {
  const a = points[i];
  const b = points[(i + 1) % points.length];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  segments.push({ a, b, dx, dy, len: Math.hypot(dx, dy), start: cum[i] });
}
export const LENGTH = segments.reduce((sum, s) => sum + s.len, 0);

/**
 * Nearest point on the centerline. Returns distance from (x, y), arc distance
 * along the lap (0..LENGTH), the nearest point itself and the unit tangent.
 */
export function nearest(x, y) {
  let best = Infinity;
  let bestSeg = 0;
  let bestT = 0;
  let px = 0;
  let py = 0;
  for (let i = 0; i < segments.length; i++) {
    const s = segments[i];
    const t = s.len > 0 ? Math.max(0, Math.min(1, ((x - s.a.x) * s.dx + (y - s.a.y) * s.dy) / (s.len * s.len))) : 0;
    const qx = s.a.x + s.dx * t;
    const qy = s.a.y + s.dy * t;
    const d2 = (x - qx) * (x - qx) + (y - qy) * (y - qy);
    if (d2 < best) {
      best = d2;
      bestSeg = i;
      bestT = t;
      px = qx;
      py = qy;
    }
  }
  const seg = segments[bestSeg];
  const inv = seg.len > 0 ? 1 / seg.len : 0;
  return {
    dist: Math.sqrt(best),
    s: (seg.start + seg.len * bestT) % LENGTH,
    x: px,
    y: py,
    tx: seg.dx * inv,
    ty: seg.dy * inv,
  };
}

/** Distance from (x, y) to the nearest point of the centerline. */
export function distanceToTrack(x, y) {
  return nearest(x, y).dist;
}

/** Point + unit tangent at arc distance s along the lap (wraps). */
export function pointAt(s) {
  const wrapped = ((s % LENGTH) + LENGTH) % LENGTH;
  let lo = 0;
  let hi = segments.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (segments[mid].start <= wrapped) lo = mid;
    else hi = mid - 1;
  }
  const seg = segments[lo];
  const t = seg.len > 0 ? Math.min(1, (wrapped - seg.start) / seg.len) : 0;
  const inv = seg.len > 0 ? 1 / seg.len : 0;
  return {
    x: seg.a.x + seg.dx * t,
    y: seg.a.y + seg.dy * t,
    tx: seg.dx * inv,
    ty: seg.dy * inv,
  };
}

function centerlinePath(ctx) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
  ctx.closePath();
}

function drawEdgeDashes(ctx) {
  const offset = TRACK_WIDTH / 2 - 6;
  ctx.save();
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLORS.dash;
  ctx.setLineDash([15, 21]);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const prev = points[(i - 1 + points.length) % points.length];
      const next = points[(i + 1) % points.length];
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const inv = 1 / (Math.hypot(dx, dy) || 1);
      const x = p.x + -dy * inv * offset * side;
      const y = p.y + dx * inv * offset * side;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

function drawStartLine(ctx) {
  const p = pointAt(0);
  const angle = Math.atan2(p.ty, p.tx);
  const cols = 8;
  const cellW = TRACK_WIDTH / cols;
  const cellL = 9;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(angle);
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? COLORS.checkerB : COLORS.checkerA;
      ctx.fillRect((r - 1) * cellL, -TRACK_WIDTH / 2 + c * cellW, cellL + 0.5, cellW + 0.5);
    }
  }
  ctx.restore();
}

/** Draw the circuit (two layered strokes + edge dashes + checkered start line). */
export function drawTrack(ctx) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  centerlinePath(ctx);
  ctx.strokeStyle = COLORS.roadEdge;
  ctx.lineWidth = TRACK_WIDTH + 14;
  ctx.stroke();

  centerlinePath(ctx);
  ctx.strokeStyle = COLORS.asphalt;
  ctx.lineWidth = TRACK_WIDTH;
  ctx.stroke();

  drawEdgeDashes(ctx);
  drawStartLine(ctx);
  ctx.restore();
}
