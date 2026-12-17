// Probe Luftweg (QA-Spaß 04.12., Frostsee): flyers and air ships cut the corner over the frozen lake (map.air, the air
// route from CONFIG.maps.<id>.airway). Where the air route leaves the ground lanes it gets a pale dashed line that
// flows in the flight direction and small flyer rhombs (the flyer silhouette, ART table) pointing the way – the
// player sees before the first air wave where a flak by the shore hits. Drawn by render.js after the ways.
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { TERRAIN, airOf, getMap } from './sim/map.js';
import { def, centerOf, getNetwork } from './sim/network.js';
import { towerStats, towerRange } from './sim/towers.js';

// Luftweg-Abdeckung (QA-Spaß 05.12., Note 6/10: „Ob meine Flak die Linie trifft, sehe ich erst, wenn Flieger durchkommen“):
// the whole air route (also where it shares a lane) is sampled; every sample knows whether a flak reaches it. Supplied
// flak = warm glow, flak without shrapnel or network = red dashes, the rest stays the grey dashed line. While a flak is
// placed, the preview lights the stretch it adds. Placement is a decision before the wave, not after the breach.

/** Points along the whole air route every CONFIG.airCover.step tiles: Float32Array [x0, y0, x1, y1, …] (cached per map). */
export function airSamples(map) {
  if (!map.air) return null;
  if (map.airSamples) return map.airSamples;
  const { pts, segLen } = map.air;
  const step = CONFIG.airCover.step;
  const out = [];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const n = Math.max(1, Math.round(segLen[i - 1] / step));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) out.push(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n);
  }
  map.airSamples = Float32Array.from(out);
  return map.airSamples;
}

/**
 * Whether a tower of building def `d` counts as air cover: the flak where it can be built, else every tower that hits
 * flyers (Kohlental, QA-Spaß 16.12.: the crossbows guard the air route of the first map).
 */
export function airTower(state, d) {
  if (!d?.tower) return false;
  return CONFIG.buildings.flak.maps.includes(state.mapId) ? !!d.tower.air : !d.tower.ground;
}

/** Air-cover towers (airTower) as rings: [{ x, y, r, ready }] – ready = in the network with ammo for a shot. */
export function flakRings(state) {
  const net = getNetwork(state);
  const out = [];
  for (const b of state.buildings) {
    if (!airTower(state, def(b.type))) continue;
    const t = towerStats(b);
    const c = centerOf(b);
    out.push({ x: c.x, y: c.y, r: towerRange(state, b, t), ready: net.online(b) && (b.input?.[t.ammo] ?? 0) >= t.ammoPerShot });
  }
  return out;
}

/**
 * QA-Spaß 16.12. (Kohlental W11: „Eine Armbrust an der Linie ändert nichts, das ich sehe“): the air-cover towers whose
 * ring reaches the air route – „Luftschutz 1 von 3“ in the preview. 0 without an air route.
 */
export function airGuards(state, map = getMap(state.mapId)) {
  const s = airOf(state, map) ? airSamples(map) : null;
  if (!s) return 0;
  let k = 0;
  for (const g of flakRings(state)) {
    const r2 = g.r * g.r + 1e-9;
    for (let i = 0; i < s.length; i += 2) {
      const dx = s[i] - g.x;
      const dy = s[i + 1] - g.y;
      if (dx * dx + dy * dy <= r2) { k++; break; }
    }
  }
  return k;
}

/** Cover per sample (Uint8Array): 0 = no flak, 1 = only flak without shrapnel or network, 2 = a supplied flak. */
export function airCover(map, rings, out = null) {
  const s = airSamples(map);
  if (!s) return null;
  const n = s.length / 2;
  const cover = out && out.length === n ? out.fill(0) : new Uint8Array(n);
  for (const g of rings) {
    const r2 = g.r * g.r + 1e-9;
    const v = g.ready ? 2 : 1;
    for (let i = 0; i < n; i++) {
      if (cover[i] >= v) continue;
      const dx = s[i * 2] - g.x;
      const dy = s[i * 2 + 1] - g.y;
      if (dx * dx + dy * dy <= r2) cover[i] = v;
    }
  }
  return cover;
}

/** Share of the air route a set of rings covers (0..1, any flak counts). For tests and the bot plans. */
export function airShare(map, rings) {
  const cover = airCover(map, rings.map((g) => ({ ...g, ready: true })));
  if (!cover) return 0;
  let k = 0;
  for (const v of cover) if (v) k++;
  return k / cover.length;
}

/**
 * POLISH (QA 17.12., Kohlental W10: „die rote Linie liegt bei offener Vorschau fast ganz unter dem Panel“): the open
 * air route hides under the screen rect `panel` and no open stretch shows left of it in `free` (screen rect between top
 * bar and build bar; the panel does not count). Returns
 * the x span of the hidden stretch in world px { x0, x1 } (camera.js revealLeftOf moves it out), else null.
 * cam: { x, y, zoom, viewW, viewH }. Only the samples no air tower reaches count: a covered route needs no look.
 */
export function airHidden(state, map, cam, panel, free) {
  const s = airOf(state, map) ? airSamples(map) : null;
  if (!s) return null;
  const T = CONFIG.world.tile;
  const cover = airCover(map, flakRings(state));
  let x0 = Infinity, x1 = -Infinity;
  for (let i = 0; i < cover.length; i++) {
    if (cover[i]) continue;
    const sx = (s[i * 2] * T - cam.x) * cam.zoom + cam.viewW / 2;
    const sy = (s[i * 2 + 1] * T - cam.y) * cam.zoom + cam.viewH / 2;
    if (sy < free.top || sy > free.bottom) continue;
    if (sx >= free.left && sx <= Math.min(free.right, panel.left)) return null; // an open stretch shows already
    if (sx >= panel.left && sx <= panel.right && sy >= panel.top && sy <= panel.bottom) { x0 = Math.min(x0, s[i * 2] * T); x1 = Math.max(x1, s[i * 2] * T); }
  }
  return x1 >= x0 ? { x0, x1 } : null;
}

/** Whole tiles of air route a new flak at (cx, cy) with range r adds (samples no flak reaches yet). 0 without air. */
export function airGain(state, map, cx, cy, r) {
  const s = airSamples(map);
  if (!s) return 0;
  const cover = airCover(map, flakRings(state));
  const r2 = r * r + 1e-9;
  let k = 0;
  for (let i = 0; i < cover.length; i++) {
    if (cover[i]) continue;
    const dx = s[i * 2] - cx;
    const dy = s[i * 2 + 1] - cy;
    if (dx * dx + dy * dy <= r2) k++;
  }
  return Math.round(k * CONFIG.airCover.step);
}

// Per-frame cache of the drawn cover (render): refreshed every `coverEvery` s or when the buildings change.
const COVER_EVERY = 0.25;
let coverMemo = { state: null, map: null, t: -1, n: -1, rev: -1, cover: null };

function drawnCover(state, map, now) {
  const m = coverMemo;
  if (m.state !== state || m.map !== map || m.n !== state.buildings.length || m.rev !== state.netRev || now - m.t > COVER_EVERY || now < m.t) {
    m.state = state; m.map = map; m.n = state.buildings.length; m.rev = state.netRev; m.t = now;
    m.cover = airCover(map, flakRings(state), m.cover);
  }
  return m.cover;
}

/** Strokes the runs of samples where pick(i) is true as polylines (one path). */
function strokeRuns(ctx, s, n, T, pick) {
  ctx.beginPath();
  let open = false;
  for (let i = 0; i < n; i++) {
    if (!pick(i)) { open = false; continue; }
    const x = s[i * 2] * T;
    const y = s[i * 2 + 1] * T;
    if (!open) {
      // a run starts half a step early, so a single sample still shows as a short dash
      const j = i > 0 ? i - 1 : i;
      ctx.moveTo((s[j * 2] * T + x) / 2, (s[j * 2 + 1] * T + y) / 2);
      open = true;
    }
    ctx.lineTo(x, y);
  }
  ctx.stroke();
}

/**
 * ART X2 (12.12.): crosses (×) on the runs of samples where pick(i) is true, one every `every` tiles along the route
 * (between the samples too). Each run starts with a cross, so a short covered stretch still shows one. Returns the count.
 */
export function strokeCrosses(ctx, s, n, T, pick, every, size) {
  const h = (size * T) / 2 / Math.SQRT2;
  const cross = (x, y) => {
    ctx.moveTo((x * T) - h, (y * T) - h); ctx.lineTo((x * T) + h, (y * T) + h);
    ctx.moveTo((x * T) - h, (y * T) + h); ctx.lineTo((x * T) + h, (y * T) - h);
  };
  let count = 0;
  let next = 0; // distance from the previous sample to the next cross
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    if (!pick(i)) continue;
    if (i === 0 || !pick(i - 1)) { cross(s[i * 2], s[i * 2 + 1]); count++; next = every; continue; } // a run starts
    const x0 = s[i * 2 - 2], y0 = s[i * 2 - 1], x1 = s[i * 2], y1 = s[i * 2 + 1];
    const len = Math.hypot(x1 - x0, y1 - y0);
    for (; next <= len + 1e-6; next += every) { const k = next / len; cross(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k); count++; }
    next -= len;
  }
  ctx.stroke();
  return count;
}

/** Cover glow on the air route and the stretch a flak preview adds (ghost from placement.js). */
function drawCover(ctx, state, map, T, zoom, now, ghost) {
  const hasFlak = state.buildings.some((b) => airTower(state, def(b.type)));
  const g = ghost && !ghost.off && ghost.airRange ? ghost : null;
  if (!hasFlak && !g) return;
  const s = airSamples(map);
  const n = s.length / 2;
  const cover = drawnCover(state, map, now);
  const C = THEME.airway.cover;
  const D = CONFIG.dayPlate.includes(state.mapId) ? C.day : null; // ART X2: by day crosses instead of gold
  const px = 1 / zoom;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (hasFlak) {
    const ready = (i) => cover[i] === 2;
    if (D) {
      ctx.strokeStyle = D.line;
      ctx.lineWidth = D.lineW * px;
      strokeRuns(ctx, s, n, T, ready);
      ctx.strokeStyle = D.cross;
      ctx.lineWidth = D.crossW * px;
      strokeCrosses(ctx, s, n, T, ready, D.every, D.size);
    } else {
      ctx.strokeStyle = C.halo;
      ctx.lineWidth = C.haloW * px;
      strokeRuns(ctx, s, n, T, ready);
      ctx.strokeStyle = C.core;
      ctx.lineWidth = C.coreW * px;
      strokeRuns(ctx, s, n, T, ready);
    }
    ctx.strokeStyle = C.dry;
    ctx.lineWidth = C.dryW * px;
    ctx.setLineDash([C.dryDash * px, C.dryGap * px]);
    strokeRuns(ctx, s, n, T, (i) => cover[i] === 1);
    ctx.setLineDash([]);
  }
  if (g) {
    const r2 = g.airRange * g.airRange + 1e-9;
    const wave = Math.sin(now * C.pulse * Math.PI) ** 2;
    const gain = (i) => cover[i] !== 2 && (s[i * 2] - g.cx) ** 2 + (s[i * 2 + 1] - g.cy) ** 2 <= r2;
    if (D) { // ART X2: the crosses of the new stretch pulse, no light stripe
      ctx.globalAlpha = g.ok ? D.lo + (D.hi - D.lo) * wave : D.lo;
      ctx.strokeStyle = D.cross;
      ctx.lineWidth = D.crossW * px;
      strokeCrosses(ctx, s, n, T, gain, D.every, D.size);
    } else {
      ctx.globalAlpha = g.ok ? 0.6 + 0.4 * wave : 0.35;
      ctx.strokeStyle = C.gain;
      ctx.lineWidth = C.gainW * px;
      strokeRuns(ctx, s, n, T, gain);
    }
  }
  ctx.restore();
}

/** Stretches of the air route off the ground lanes: [{ x0, y0, x1, y1, len }] in tiles (cached per map). */
export function airLegs(map) {
  if (!map.air) return [];
  if (map.airLegs) return map.airLegs;
  const pts = map.air.pts;
  const legs = [];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const mx = Math.floor((x0 + x1) / 2);
    const my = Math.floor((y0 + y1) / 2);
    if (map.terrainAt(mx, my) === TERRAIN.path) continue; // shared with a lane: the lane chevrons show it
    legs.push({ x0, y0, x1, y1, len: Math.hypot(x1 - x0, y1 - y0) });
  }
  map.airLegs = legs;
  return legs;
}

/** True while an air enemy is on the map (the line is stronger then). */
function airborne(state) {
  for (const e of state.enemies) if (e.hp > 0 && CONFIG.enemies[e.type]?.air) return true;
  return false;
}

export function drawAirway(ctx, state, map, T, zoom, now, ghost = null) {
  if (!airOf(state, map)) return;
  const legs = airLegs(map);
  drawLegs(ctx, state, legs, T, zoom, now);
  drawCover(ctx, state, map, T, zoom, now, ghost);
}

/** The pale dashed line with flyer rhombs where the air route leaves the lanes. */
function drawLegs(ctx, state, legs, T, zoom, now) {
  if (!legs.length) return;
  const A = THEME.airway;
  const px = 1 / zoom;
  ctx.save();
  ctx.globalAlpha = airborne(state) ? A.alphaWave : A.alpha;
  ctx.strokeStyle = A.line;
  ctx.lineWidth = A.width * px;
  ctx.lineCap = 'round';
  ctx.setLineDash([A.dash * px, A.gap * px]);
  ctx.lineDashOffset = -((now * A.flow) % (A.dash + A.gap)) * px; // the dashes flow towards the exit
  ctx.beginPath();
  for (const l of legs) {
    ctx.moveTo(l.x0 * T, l.y0 * T);
    ctx.lineTo(l.x1 * T, l.y1 * T);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  // Flyer rhombs along each leg, tip ahead (ART: flyer = rhomb 0.54 × 0.40).
  ctx.fillStyle = A.glyph;
  const h = A.size * T * 0.5;
  const w = h * 0.74;
  for (const l of legs) {
    const ux = (l.x1 - l.x0) / l.len;
    const uy = (l.y1 - l.y0) / l.len;
    for (let s = A.every / 2; s < l.len - 0.4; s += A.every) {
      const x = (l.x0 + ux * s) * T;
      const y = (l.y0 + uy * s) * T;
      ctx.beginPath();
      ctx.moveTo(x + ux * h, y + uy * h);
      ctx.lineTo(x - uy * w, y + ux * w);
      ctx.lineTo(x - ux * h * 0.6, y - uy * h * 0.6);
      ctx.lineTo(x + uy * w, y - ux * w);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}
