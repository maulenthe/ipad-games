// SL-028: status mark on a building (Mini Metro style: one round chip, one icon, readable at any zoom).
// Pure: reads a building, returns what the chip shows. render.js draws it.
import { def } from './sim/network.js';

/**
 * { kind: 'offline' | 'paused' | 'depleted' | 'frozen' | 'noInput' | 'outputFull', good: string | null } or null.
 * noInput names the first missing input good, outputFull the good that fills the store.
 * Towers show their own ammo gauge, so they get a mark only when offline.
 */
export function statusMark(b) {
  const d = def(b.type);
  if (b.status === 'offline') return { kind: 'offline', good: null };
  if (d.tower) return null;
  if (b.status === 'paused') return { kind: 'paused', good: null };
  // SL-055 map 8: the field under this extractor is worked out – tear it down, build on the next field.
  if (b.status === 'depleted') return { kind: 'depleted', good: Object.keys(d.recipe?.out ?? {})[0] ?? null };
  if (b.status === 'frozen') return { kind: 'frozen', good: null }; // Probe „Feuer am Osttor“: the oil thaws (sim/coldoil.js)
  if (b.status === 'noInput') {
    if (d.lab) return { kind: 'noInput', good: Object.keys(d.lab.fp).at(-1) ?? null };
    const r = d.recipe;
    if (!r) return null;
    for (const g in r.in) if ((b.input?.[g] ?? 0) < r.in[g]) return { kind: 'noInput', good: g };
    return { kind: 'noInput', good: Object.keys(r.in)[0] ?? null };
  }
  if (b.status === 'outputFull') {
    let best = null;
    for (const g in b.output ?? {}) if (best === null || b.output[g] > b.output[best]) best = g;
    return { kind: 'outputFull', good: best ?? Object.keys(d.recipe?.out ?? {})[0] ?? null };
  }
  return null;
}

/**
 * Art 2026-12-02: a chip on the map means „act here“. „Lager voll“ (outputFull) needs no action: it shows as a
 * brass store bar and gets a chip only in the network view. Waiting for a good, offline and paused keep the chip.
 */
export function chipShown(mark, showNet) {
  return !!mark && (mark.kind !== 'outputFull' || !!showNet);
}

/**
 * QA 2026-12-01: a tower that waits for its first ammo in the build phase is no alarm. True when tower b
 * is empty or low, no wave runs and ammo for it is on the way (a carrier has it). The panel then says
 * „Munition kommt“ in a neutral colour and the map shows no ⚠ and no red ring.
 */
export function ammoComing(state, b) {
  const d = def(b.type);
  if (!d.tower || state.phase === 'wave') return false;
  if (b.status !== 'noAmmo' && b.status !== 'lowAmmo') return false;
  return (b.incoming?.[d.tower.ammo] ?? 0) > 0;
}

/**
 * Art 2026-12-01: ammo warning badge of a tower. s = tower size in world px, zoom = camera zoom,
 * G = CONFIG.anim.ammoGauge. Returns the badge width in world px: about `warn` screen px, at most
 * `badgeMax` of the tower on screen (the tower symbol stays visible), never under `badgeMin` screen px.
 * The centre sits on the top right corner, so the badge covers at most a quarter of the tower.
 */
export function warnBadgeSize(s, zoom, G) {
  const fit = Math.min(G.badgeMax * s, Math.max(G.warn / zoom, G.warn));
  return Math.max(fit, G.badgeMin / zoom);
}

/**
 * Art 2026-12-02: carrier tokens never lie on top of each other. xs/ys = token centres (n of them),
 * minD = merge distance. Writes into `count` (length ≥ n): count[i] = how many tokens token i stands for
 * (0 = drawn by an earlier token, it is not drawn itself). First come first served, no allocation.
 */
export function mergeTokens(xs, ys, n, minD, count) {
  const d2 = minD * minD;
  for (let i = 0; i < n; i++) {
    count[i] = 1;
    for (let j = 0; j < i; j++) {
      if (count[j] === 0) continue;
      const dx = xs[i] - xs[j];
      const dy = ys[i] - ys[j];
      if (dx * dx + dy * dy < d2) { count[j]++; count[i] = 0; break; }
    }
  }
}

/**
 * ART N3: a polyline moved sideways by d tiles (left of the walking direction for d > 0, right for d < 0), with
 * mitred corners (mitre at most 4 × d) – the two road edges for the red edge lines of a broken front.
 */
export function offsetLine(pts, d) {
  const out = [];
  const n = pts.length;
  const norm = (a, b) => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    return [-dy / l, dx / l];
  };
  for (let i = 0; i < n; i++) {
    const n0 = i > 0 ? norm(pts[i - 1], pts[i]) : null;
    const n1 = i < n - 1 ? norm(pts[i], pts[i + 1]) : null;
    let mx;
    let my;
    if (!n0 || !n1) [mx, my] = n0 || n1 || [0, 0];
    else {
      const sx = n0[0] + n1[0];
      const sy = n0[1] + n1[1];
      const l = Math.hypot(sx, sy);
      if (l < 1e-6) [mx, my] = n1; // U-turn: no mitre
      else {
        const k = Math.min(4, 1 / ((sx / l) * n0[0] + (sy / l) * n0[1]));
        mx = (sx / l) * k;
        my = (sy / l) * k;
      }
    }
    out.push([pts[i][0] + mx * d, pts[i][1] + my * d]);
  }
  return out;
}
