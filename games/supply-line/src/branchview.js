// ART S „Die Weiche zeigt sich am Stück“ (09.12.): the way an HQ or depot took shows in its silhouette, and the land a
// way would add shows as a soft shape before the choice. Rule: „weiter wächst nach außen, stärker nach innen und oben“.
// Leitstelle (HQ way 0): mast, arms, rail ring · Zeughaus (HQ way 1): crates, merlons, shield · Umschlag (depot way 0):
// switch tongues · Arsenal (depot way 1): crates in the ring. Values: THEME.branch (sizes in tiles).
import { CONFIG } from './config.js';
import { THEME, tint } from './theme.js';

const B = THEME.branch;
const TAU = Math.PI * 2;

/** Stage on the chosen way: 1 for the first stage after the choice (HQ II, depot II), 2, 3. */
export function branchTier(b) {
  return Math.max(1, (b.level ?? 1) - 1);
}

/** Zeughaus notches on the towers: the stage of the HQ way 1 (0 = no Zeughaus) and the tower types it skips. */
export function armsNotches(state) {
  const hq = state.buildings.find((h) => h.type === 'hq' && h.branch === 1);
  if (!hq) return { n: 0, skip: [] };
  return { n: Math.min(B.notch.max, branchTier(hq)), skip: CONFIG.buildings.hq.branches[1].skip ?? [] };
}

function crate(ctx, x, y, c, f) {
  ctx.fillStyle = B.crate;
  ctx.strokeStyle = B.crateEdge;
  ctx.lineWidth = Math.max(1, f * 0.02);
  ctx.fillRect(x, y, c, c);
  ctx.strokeRect(x, y, c, c);
  ctx.fillStyle = B.band; // one brass band, 1 px
  ctx.fillRect(x, y + c * 0.45, c, 1);
}

/** Copper notches (angles) at the front of a tower socket: n = Zeughaus stage (S1), `a` = opacity (S3 ghost 0.5). */
export function drawArmsNotch(ctx, x, y, s, n, a = 1) {
  const N = B.notch;
  const f = CONFIG.world.tile;
  const w = N.size * f;
  ctx.globalAlpha = a;
  ctx.strokeStyle = THEME.copper;
  ctx.lineWidth = N.w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const cy = y + s * 0.95 - i * N.gap * f;
    ctx.moveTo(x + s / 2 - w, cy);
    ctx.lineTo(x + s / 2, cy - w * 0.6);
    ctx.lineTo(x + s / 2 + w, cy);
  }
  ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.globalAlpha = 1;
}

function leitstelle(ctx, x, y, s, tier, detail, lamp, angle) {
  const f = CONFIG.world.tile;
  const M = B.mast;
  if (tier >= 3) { // IV: rail ring with four switch tongues at the diagonals
    const cx = x + s / 2, cy = y + s / 2, r = B.rail.r * f;
    ctx.globalAlpha = B.rail.a;
    ctx.strokeStyle = THEME.brass;
    ctx.lineWidth = B.rail.w;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + i * Math.PI / 2;
      ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.lineTo(cx + Math.cos(a) * (r + B.rail.tongue * f), cy + Math.sin(a) * (r + B.rail.tongue * f));
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // II: signal mast at the upper corner (left: the flag stands on the right), lamp in the biome light on top
  const mx = x + s * 0.08;
  const top = y + s * 0.4 - M.h * f;
  ctx.fillStyle = THEME.brass;
  ctx.fillRect(mx - M.w * f / 2, top, M.w * f, M.h * f);
  if (tier >= 2) { // III: two signal arms out at both sides
    ctx.strokeStyle = THEME.copper;
    ctx.lineWidth = M.armW;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const side of [-1, 1]) {
      ctx.moveTo(mx, top + f * 0.12);
      ctx.lineTo(mx + side * M.arm * f * 0.8, top + f * 0.12 - M.arm * f * 0.6);
    }
    ctx.stroke();
    ctx.lineCap = 'butt';
  }
  if (detail) { // the beam turns while carriers run at the HQ (angle from render.js, stands in a pause)
    const half = (M.cone / 2) * Math.PI / 180;
    ctx.fillStyle = tint(M.coneCol, M.coneA);
    ctx.beginPath();
    ctx.moveTo(mx, top);
    ctx.arc(mx, top, M.coneLen * f, angle - half, angle + half);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = lamp;
  ctx.beginPath(); ctx.arc(mx, top, M.lamp * f / 2, 0, TAU); ctx.fill();
}

function zeughaus(ctx, x, y, s, tier, detail) {
  const f = CONFIG.world.tile;
  if (detail) { // II: a stack of two crates left and right of the hall
    const c = B.stack * f;
    for (const sx of [x + s * 0.14 - c * 0.7, x + s * 0.86 - c * 0.3]) {
      crate(ctx, sx, y + s * 0.86 - c, c, f);
      crate(ctx, sx, y + s * 0.86 - c * 2, c, f);
    }
  }
  if (tier >= 2) { // III: five merlons on the hall edge – the HQ becomes a fortress
    const M = B.merlon;
    const rx = x + s * 0.14, rw = s * 0.72;
    ctx.fillStyle = THEME.steelDark;
    ctx.strokeStyle = THEME.edgeLight.color;
    ctx.lineWidth = 1;
    for (let i = 0; i < M.n; i++) {
      const mx = rx + (rw - M.w * f) * i / (M.n - 1);
      ctx.fillRect(mx, y + s * 0.38 - M.h * f, M.w * f, M.h * f);
      ctx.strokeRect(mx, y + s * 0.38 - M.h * f, M.w * f, M.h * f);
    }
  }
  if (tier >= 3) { // IV: copper shield (pointed, brass rim – never a round badge) with two crossed barrels over the gate
    const r = B.shield.d * f / 2, cx = x + s / 2, cy = y + s * 0.4;
    ctx.fillStyle = THEME.copper;
    ctx.strokeStyle = THEME.brass;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - r, cy - r);
    ctx.lineTo(cx + r, cy - r);
    ctx.lineTo(cx + r, cy);
    ctx.quadraticCurveTo(cx + r, cy + r * 0.7, cx, cy + r * 1.3);
    ctx.quadraticCurveTo(cx - r, cy + r * 0.7, cx - r, cy);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = B.shield.cross;
    ctx.fillStyle = B.shield.cross;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.6, cy + r * 0.6); ctx.lineTo(cx + r * 0.55, cy - r * 0.55);
    ctx.moveTo(cx + r * 0.6, cy + r * 0.6); ctx.lineTo(cx - r * 0.55, cy - r * 0.55);
    ctx.stroke();
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + side * r * 0.55, cy - r * 0.55, 1.8, 0, TAU); ctx.fill(); } // muzzles
  }
}

function umschlag(ctx, x, y, s, tier) {
  const f = CONFIG.world.tile;
  const T = B.tongue;
  const cx = x + s / 2, cy = y + s / 2, r0 = THEME.role.node.r * s;
  const dirs = tier >= 2 ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : [[1, 0], [-1, 0]];
  ctx.strokeStyle = THEME.brass;
  ctx.lineWidth = T.w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const [dx, dy] of dirs) {
    const ex = cx + dx * (r0 + T.len * f), ey = cy + dy * (r0 + T.len * f);
    ctx.moveTo(cx + dx * r0, cy + dy * r0);
    ctx.lineTo(ex, ey);
    ctx.moveTo(ex - dy * T.stop * f / 2, ey - dx * T.stop * f / 2); // buffer stop across the end
    ctx.lineTo(ex + dy * T.stop * f / 2, ey + dx * T.stop * f / 2);
  }
  ctx.stroke();
  ctx.lineCap = 'butt';
}

function arsenal(ctx, x, y, s, tier) {
  const f = CONFIG.world.tile;
  const X = B.box;
  const c = X.size * f, cx = x + s / 2, cy = y + s / 2;
  for (let layer = 0; layer < Math.min(2, tier); layer++) { // I: four crates in the quarters, II: a second layer on top
    const lift = layer * X.lift * f;
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      crate(ctx, cx + dx * X.at * s - c / 2 - lift, cy + dy * X.at * s - c / 2 - lift, c, f);
    }
  }
}

/**
 * The parts of the chosen way on an HQ or depot (S1, S2). `lamp` = biome light colour, `angle` = Leitstelle beam.
 * Under THEME.branch.detailZoom only the silhouette: mast, merlons, tongues.
 */
export function drawBranch(ctx, b, x, y, s, zoom, lamp, angle) {
  if (zoom < B.minZoom) return;
  const tier = branchTier(b);
  const detail = zoom >= B.detailZoom;
  if (b.type === 'hq') {
    if (b.branch === 0) leitstelle(ctx, x, y, s, tier, detail, lamp, angle);
    else zeughaus(ctx, x, y, s, tier, detail);
  } else if (b.branch === 0) umschlag(ctx, x, y, s, tier);
  else if (detail) arsenal(ctx, x, y, s, tier);
}

/**
 * S3 „Land statt Kacheln“: the new land of a way as one soft shape (a tile grid scaled up smoothly: the edge fades over
 * half a tile on each side), a running brass dash on the new radius where it borders new land, a brass dot per tower spot.
 * One cache per way view (main.js wayView keeps the object while the network stays the same).
 */
export function createWayPreview() {
  let key = null;
  let grid = null;
  let edges = [];

  function build(g, map, T, color) {
    key = g;
    grid = null;
    edges = [];
    if (!g.tiles.length) return;
    grid = document.createElement('canvas');
    grid.width = map.cols;
    grid.height = map.rows;
    const gc = grid.getContext('2d');
    gc.fillStyle = color;
    const isNew = new Uint8Array(map.cols * map.rows);
    for (const [c, r] of g.tiles) { gc.fillRect(c, r, 1, 1); isNew[r * map.cols + c] = 1; }
    // the brass edge: runs of the new circle whose inside (a third of a tile in) is new land
    for (const ring of g.rings) {
      const n = Math.max(24, Math.ceil(ring.r * 24));
      let run = null;
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * TAU;
        const ix = Math.floor(ring.x + Math.cos(a) * (ring.r - 0.35));
        const iy = Math.floor(ring.y + Math.sin(a) * (ring.r - 0.35));
        const on = ix >= 0 && iy >= 0 && ix < map.cols && iy < map.rows && isNew[iy * map.cols + ix];
        if (on) { if (!run) { run = []; edges.push(run); } run.push(ring.x * T + Math.cos(a) * ring.r * T, ring.y * T + Math.sin(a) * ring.r * T); }
        else run = null;
      }
    }
  }

  /** g = wayView ({ tiles, rings, spots, arms, … }), alpha = fade (0..1), day = the day plate, lamp = biome light. */
  function draw(ctx, g, map, T, now, alpha, day, lamp) {
    const P = B.preview;
    if (g !== key) build(g, map, T, day ? P.day.color : lamp);
    if (grid) {
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.globalAlpha = alpha * (day ? P.day.a : P.a);
      if (day) ctx.globalCompositeOperation = P.day.blend;
      ctx.drawImage(grid, 0, 0, map.cols * T, map.rows * T);
      ctx.restore();
    }
    ctx.globalAlpha = alpha * P.edgeA;
    ctx.strokeStyle = THEME.brass;
    ctx.lineWidth = P.edgeW;
    ctx.setLineDash(P.dash);
    ctx.lineDashOffset = -now * P.speed; // runs clockwise (angles grow clockwise on screen)
    for (const run of edges) {
      ctx.beginPath();
      ctx.moveTo(run[0], run[1]);
      for (let i = 2; i < run.length; i += 2) ctx.lineTo(run[i], run[i + 1]);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = THEME.brass;
    for (let i = 0; i < Math.min(P.spots, g.spots.length); i++) {
      const [c, r] = g.spots[i];
      ctx.beginPath(); ctx.arc((c + 0.5) * T, (r + 0.5) * T, P.spot * T / 2, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  return { draw };
}
