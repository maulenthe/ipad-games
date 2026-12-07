// ART N (Art 07.12.): detail levels by screen px per tile – „Auf Abstand spricht nur, was du jetzt tun musst.“
// near (≥ CONFIG.lod.near): everything as before; mid: one chevron, gauges only when low, one triangle per group;
// far (< CONFIG.lod.far): no chevrons, no gauges, a red dot for an empty tower, nothing for a low one.
// Pure helpers (no DOM, no canvas) – drawn by render.js, veteranview.js and bondview.js.
import { CONFIG } from './config.js';

/**
 * U7 „Rot sparen“ (CEO/Gesellschafter 03.12.): red only for what costs lives now. An empty tower is red during a
 * wave; in the build phase nothing costs lives yet, so it carries the amber of „knapp“ (the triangle and the far dot
 * stay where they are). Returns 'danger' | 'warn' | null (full enough: the gauge in the good's colour).
 */
export function warnTone(empty, low, phase) {
  if (empty) return phase === 'wave' ? 'danger' : 'warn';
  return low ? 'warn' : null;
}

/** Detail level for T world px per tile at camera zoom `zoom`: 'near' | 'mid' | 'far'. */
export function lodOf(T, zoom) {
  const p = T * zoom;
  return p >= CONFIG.lod.near ? 'near' : p >= CONFIG.lod.far ? 'mid' : 'far';
}

export const SIGN = { none: 0, dot: 1, tri: 2 };

const group = []; // reused: group index per warning
const stack = [];

/**
 * N2: which sign each hungry tower gets. xs/ys = tower centres in tiles, empty[i] = 1 for „Munition leer“,
 * since[i] = time the tower ran empty (smaller = longer), n = count; writes SIGN values into `out`.
 * near: every warning a triangle. mid/far: warnings at most CONFIG.lod.group tiles apart form one group
 * (chained); per group only the most urgent tower (empty before low, then the longest empty) keeps its
 * triangle – on far only if it is empty. Other empty towers get the dot, other low towers nothing.
 */
export function warnSigns(level, xs, ys, empty, since, n, out) {
  if (level === 'near') {
    for (let i = 0; i < n; i++) out[i] = SIGN.tri;
    return out;
  }
  const d2 = CONFIG.lod.group * CONFIG.lod.group;
  group.length = n;
  group.fill(-1, 0, n);
  let g = 0;
  for (let i = 0; i < n; i++) {
    if (group[i] >= 0) continue;
    group[i] = g;
    stack.length = 0;
    stack.push(i);
    while (stack.length) {
      const a = stack.pop();
      for (let j = 0; j < n; j++) {
        if (group[j] >= 0) continue;
        const dx = xs[a] - xs[j];
        const dy = ys[a] - ys[j];
        if (dx * dx + dy * dy <= d2) { group[j] = g; stack.push(j); }
      }
    }
    g++;
  }
  for (let k = 0; k < g; k++) {
    let best = -1;
    for (let i = 0; i < n; i++) {
      if (group[i] !== k) continue;
      if (best < 0 || urgent(i, best, empty, since)) best = i;
    }
    for (let i = 0; i < n; i++) {
      if (group[i] !== k) continue;
      if (i === best && (level === 'mid' || empty[i])) out[i] = SIGN.tri;
      else out[i] = empty[i] ? SIGN.dot : SIGN.none;
    }
  }
  return out;
}

function urgent(i, j, empty, since) {
  if (empty[i] !== empty[j]) return empty[i] > empty[j];
  return since[i] < since[j];
}

/** N1/D4: how many rank chevrons a tower of rank r shows at this level. */
export function chevronCount(level, r) {
  return level === 'near' ? r : level === 'mid' && r ? 1 : 0;
}

/** Ammo gauge: near always, mid only under CONFIG.lod.barBelow, far never. */
export function gaugeShown(level, frac) {
  return level === 'near' || (level === 'mid' && frac < CONFIG.lod.barBelow);
}

/**
 * POLISH (QA-Spaß 07.12.): gain of the shot moves (snap, jet, recoil) at camera zoom `zoom` – 1 from
 * CONFIG.anim.kick.refZoom up, refZoom / zoom below it, at most maxGain. render.js scales size and length with it.
 */
export function kickGain(zoom) {
  const K = CONFIG.anim.kick;
  if (!(zoom > 0)) return 1;
  return Math.min(K.maxGain, Math.max(1, K.refZoom / zoom));
}
