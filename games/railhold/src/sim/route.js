// Geometry of a line: straight and 45° legs with round bends. Pure functions, shared by sim, drawing hand and renderer.
const R = 30; // bend radius
const SIN = Math.SQRT1_2;

/** Bend point of the leg a→b, or null for a straight leg. `prev` = unit direction before a: the calmer turn wins. */
export function bend(a, b, prev) {
  const dx = b.x - a.x, dy = b.y - a.y, ax = Math.abs(dx), ay = Math.abs(dy), d = Math.min(ax, ay);
  if (d < 4 || Math.abs(ax - ay) < 4) return null;
  const sx = Math.sign(dx), sy = Math.sign(dy);
  const diagFirst = { x: a.x + d * sx, y: a.y + d * sy }, straightFirst = { x: b.x - d * sx, y: b.y - d * sy };
  if (!prev) return straightFirst;
  const cosDiag = prev.x * sx * SIN + prev.y * sy * SIN;
  const cosStraight = ax > ay ? prev.x * sx : prev.y * sy;
  return cosDiag > cosStraight + 1e-6 ? diagFirst : straightFirst;
}

/**
 * Path through the points. `shift(i)` gives leg i a sideways offset (parallel lines side by side).
 * Result: xs/ys points, `at` = distance at each point, `stop` = distance at each input point, len.
 */
export function buildPath(points, shift) {
  const xs = [], ys = [], at = [], stop = [0];
  let len = 0, prev = null;
  const put = (x, y) => {
    const n = xs.length;
    if (n) { const d = Math.hypot(x - xs[n - 1], y - ys[n - 1]); if (d < 0.01) return; len += d; }
    xs.push(x); ys.push(y); at.push(len);
  };
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i], b = points[i + 1], m = bend(a, b, prev), off = shift ? shift(i) : 0;
    const full = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const ox = (-(b.y - a.y) / full) * off, oy = ((b.x - a.x) / full) * off;
    put(a.x + ox, a.y + oy);
    if (m) {
      const l1 = Math.hypot(m.x - a.x, m.y - a.y), l2 = Math.hypot(b.x - m.x, b.y - m.y);
      const ux = (m.x - a.x) / l1, uy = (m.y - a.y) / l1, vx = (b.x - m.x) / l2, vy = (b.y - m.y) / l2;
      const r = Math.min(R, l1 * 0.8, l2 * 0.8);
      for (let k = 0; k <= 8; k++) {
        const t = k / 8, p = (1 - t) * (1 - t), q = 2 * t * (1 - t), s = t * t;
        put(p * (m.x - ux * r) + q * m.x + s * (m.x + vx * r) + ox, p * (m.y - uy * r) + q * m.y + s * (m.y + vy * r) + oy);
      }
      prev = { x: vx, y: vy };
    } else prev = { x: (b.x - a.x) / full, y: (b.y - a.y) / full };
    put(b.x + ox, b.y + oy);
    stop.push(len);
  }
  return { xs, ys, at, stop, len };
}

/** Writes position and direction at distance d into `out`; beyond the ends the path goes straight on. */
export function sample(path, d, out) {
  const { at, xs, ys } = path;
  let i = 1;
  while (i < at.length - 1 && at[i] < d) i++;
  const span = at[i] - at[i - 1] || 1, t = (d - at[i - 1]) / span;
  out.x = xs[i - 1] + (xs[i] - xs[i - 1]) * t;
  out.y = ys[i - 1] + (ys[i] - ys[i - 1]) * t;
  out.a = Math.atan2(ys[i] - ys[i - 1], xs[i] - xs[i - 1]);
  return out;
}

/** Nearest place on the path: writes d (distance along) and gap (distance to the point) into `out`. */
export function nearest(path, x, y, out) {
  out.gap = Infinity; out.d = 0;
  for (let i = 1; i < path.xs.length; i++) {
    const ax = path.xs[i - 1], ay = path.ys[i - 1], bx = path.xs[i] - ax, by = path.ys[i] - ay;
    const l = bx * bx + by * by || 1, t = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / l));
    const g = Math.hypot(x - ax - bx * t, y - ay - by * t);
    if (g < out.gap) { out.gap = g; out.d = path.at[i - 1] + Math.sqrt(l) * t; }
  }
  return out;
}
