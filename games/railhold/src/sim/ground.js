// The ground: roads, hills, woods and water, and what a tower is worth at a place. Pure functions.
import { CONFIG } from '../config.js';
import { nearest, sample } from './route.js';

/** Roads as smooth paths (Catmull-Rom through the points in config). */
export const ROADS = Object.fromEntries(Object.entries(CONFIG.roads).map(([id, pts]) => {
  const xs = [], ys = [], at = []; let len = 0;
  const g = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i + 1 < pts.length; i++) for (let k = i ? 1 : 0; k <= 10; k++) {
    const t = k / 10, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
    const f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
    const x = f(0), y = f(1), n = xs.length;
    if (n) len += Math.hypot(x - xs[n - 1], y - ys[n - 1]);
    xs.push(x); ys.push(y); at.push(len);
  }
  return [id, { xs, ys, at, len, stop: [0, len] }];
}));
export const ROAD_IDS = Object.keys(ROADS);

/** Every road as points 6 px apart: { road, x, y, d }. Coverage, distance and the preview all read this list. */
export const DOTS = ROAD_IDS.flatMap((road) => {
  const r = ROADS[road], out = [];
  for (let d = 0, i = 1; d < r.len; d += 6) {
    while (i < r.at.length - 1 && r.at[i] < d) i++;
    const t = (d - r.at[i - 1]) / (r.at[i] - r.at[i - 1] || 1);
    out.push({ road, d, x: r.xs[i - 1] + (r.xs[i] - r.xs[i - 1]) * t, y: r.ys[i - 1] + (r.ys[i] - r.ys[i - 1]) * t });
  }
  return out;
});

const within = (e, x, y, pad = 0) => ((x - e.x) / (e.rx + pad)) ** 2 + ((y - e.y) / (e.ry + pad)) ** 2 <= 1;
export const roadGap = (x, y) => { let m = Infinity; for (const p of DOTS) m = Math.min(m, Math.hypot(p.x - x, p.y - y)); return m; };
export const hillOpen = (s, h) => !h.wood || s.valley.clear;
export const woodOpen = (s, w) => !w.mid || !s.valley.clear;
const hillAt = (s, x, y) => CONFIG.hills.find((h) => hillOpen(s, h) && within(h, x, y)) || null;
export const wet = (x, y, pad = 0) => CONFIG.water.some((w) => within(w, x, y, pad));

/** Length of road in px within `range`, per road. */
export function coverage(x, y, range) {
  const out = {};
  for (const p of DOTS) if ((p.x - x) ** 2 + (p.y - y) ** 2 <= range * range && p.x > 0 && p.x < CONFIG.world.w && p.y > 0 && p.y < CONFIG.world.h) out[p.road] = (out[p.road] || 0) + 6;
  return out;
}
export const best = (cover) => Object.entries(cover).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

/** Why a tower cannot stand here, or '' if it can. 'later' = a depot or a mine may open here in this valley. */
export function blocked(s, x, y) {
  const c = CONFIG.site, close = (o, gap) => Math.hypot(o.x - x, o.y - y) < gap;
  if (x < c.x0 || x > c.x1 || y < c.y0 || y > c.y1) return 'edge';
  if (close(CONFIG.gate, c.gate) || s.towers.some((t) => close(t, c.tower))) return 'full';
  for (const id in CONFIG.depots) if (close(CONFIG.depots[id], c.depot)) return s.depots.some((d) => d.id === id) ? 'full' : 'later';
  for (const k in CONFIG.yards) if (close(CONFIG.yards[k], c.yard)) return s.yards.some((q) => q.kind === k) ? 'full' : 'later';
  if (wet(x, y, 14) || (s.valley.marsh && within(CONFIG.marsh, x, y))) return 'water';
  if (CONFIG.woods.some((w) => woodOpen(s, w) && within(w, x, y, 6))) return 'wood';
  if (roadGap(x, y) < c.road) return 'road';
  return '';
}

/** What a tower of this ware would be here. `hits` = shots at one runner that walks past. */
export function judge(s, ware, x, y) {
  const c = CONFIG.towers[ware], hill = !!hillAt(s, x, y), range = c.range * (hill ? CONFIG.towers.hill : 1), cover = coverage(x, y, range);
  const len = Object.values(cover).reduce((a, v) => a + v, 0), why = blocked(s, x, y) || (len < 30 ? 'far' : '');
  const risk = roadGap(x, y) < CONFIG.reach;
  return { x, y, hill, range, cover, hits: Math.round(len / CONFIG.enemies.runner.speed * c.rate * (risk ? CONFIG.towers.near : 1)), risk, why, ok: !why, join: joinAt(s, ware, x, y) };
}

const near = { d: 0, gap: 0 };
/** The one rule for a tower at a track: within `site.join` px of a line of its ware it hangs on that line. Returns the line id or 0. */
export function joinAt(s, ware, x, y) {
  let best = 0, gap = CONFIG.site.join;
  for (const l of s.lines ?? []) {
    if (!l._path || s.depots.find((d) => d.id === l.stops[0])?.ware !== ware) continue;
    if (nearest(l._path, x, y, near).gap <= gap) { gap = near.gap; best = l.id; }
  }
  return best;
}

const M = { x: 0, y: 0, a: 0 };
/** Where the mark of the next attack stands: beside the road, on its left. */
export function markAt(road, out) {
  sample(ROADS[road], CONFIG.arrowAt, M);
  out.x = M.x + Math.sin(M.a) * CONFIG.markOff; out.y = M.y - Math.cos(M.a) * CONFIG.markOff; out.a = M.a;
  return out;
}

/** The finger is broad: pull the tower to the top of a hill, or to the nearest allowed place close by. */
export function magnet(s, ware, x, y) {
  const m = CONFIG.site.magnet;
  for (const h of CONFIG.hills) if (hillOpen(s, h) && Math.hypot(h.x - x, h.y - y) < m && !blocked(s, h.x, h.y)) return judge(s, ware, h.x, h.y);
  if (blocked(s, x, y)) for (let r = 6; r <= m; r += 7) for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (!blocked(s, px, py)) return judge(s, ware, px, py);
  }
  return judge(s, ware, x, y);
}
