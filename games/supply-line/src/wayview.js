// SL-054 Lebendiges Netz (probe): ways that grow with their traffic (ART.md C1) and the carriers on them as basket,
// mine cart or train (C2). Since v0.121.0 render.js draws the ways under the buildings (layer 5, drawWayLines) and
// main.js the carriers over them (layer 8, drawWayCarts). A way still ends at the tiles of a building and is dimmed
// where it crosses the enemy path (enemies stay readable).
// Every map draws them since v0.134.0 (a map with `ways: false` draws nothing here; render.js then draws its carriers).
import { CONFIG } from './config.js';
import { def } from './sim/network.js';
import { getMap, TERRAIN } from './sim/map.js';
import { waysOn, waysRev, wayFrom } from './sim/ways.js';
import { goodToken, drawGoodIcon } from './icons.js';
import { mergeTokens } from './marks.js';
import { THEME } from './theme.js';
import { WAY_COLORS } from './way-theme.js';
import { softPuff } from './fxview.js';
import { ringGap } from './nodeview.js';

const W = CONFIG.ways;
const A = CONFIG.anim;
const TAU = Math.PI * 2;

const DIM = 0.35; // locked or cut ways (ART C1: the line keeps its stage, 35 % opacity)
const CROSS = 0.3; // where a way crosses the enemy path
const STEP = 0.05; // tiles – sampling step of the geometry cache (fine enough to end a way at a ring edge)
const RING = ringGap('depot'); // tiles: radius of a ring node (ART I1)

/** True while this state draws its carriers here (main.js hides them from render.js for that frame). */
export function waysDrawCarriers(state) {
  return waysOn(state);
}

// ---------- geometry cache (rebuilt when the network or a stage changes) ----------
let geo = { state: null, netRev: -1, rev: -1, list: [], byPair: new Map() };
const seen = new Map(); // key -> stage last frame (grow animation)
const grows = new Map(); // key -> { from: stage, t0: seconds, rev: bool (grow from b to a) }

function pairCode(a, b) {
  return a < b ? a * 1e6 + b : b * 1e6 + a;
}

function rebuild(state) {
  const map = getMap(state.mapId);
  const cols = map.cols;
  const rows = map.rows;
  const occ = new Uint8Array(cols * rows);
  const byId = new Map();
  for (const b of state.buildings) {
    byId.set(b.id, b);
    const s = def(b.type).size;
    const mark = ringGap(b.type) === null ? 1 : 2; // ART I3: a way docks at the ring of a node, not at its tile edge
    for (let r = b.row; r < b.row + s; r++) for (let c = b.col; c < b.col + s; c++) if (c >= 0 && r >= 0 && c < cols && r < rows) occ[r * cols + c] = mark;
  }
  const list = [];
  const byPair = new Map();
  for (const key in state.ways ?? {}) {
    const [ia, ib] = key.split('-').map(Number);
    const a = byId.get(ia);
    const b = byId.get(ib);
    if (!a || !b) continue;
    const sa = def(a.type).size;
    const sb = def(b.type).size;
    const ax = a.col + sa / 2, ay = a.row + sa / 2, bx = b.col + sb / 2, by = b.row + sb / 2;
    const len = Math.hypot(bx - ax, by - ay);
    if (len < 0.5) continue;
    const ux = (bx - ax) / len, uy = (by - ay) / len;
    // Visible intervals [from, to, alpha] along a → b: hidden on building tiles, dimmed on the enemy path.
    const iv = [];
    let cur = -1;
    let start = 0;
    for (let d = 0; d <= len + 1e-6; d += STEP) {
      const x = ax + ux * d, y = ay + uy * d;
      const c = Math.floor(x), r = Math.floor(y);
      const inside = c >= 0 && r >= 0 && c < cols && r < rows;
      const o = inside ? occ[r * cols + c] : 1;
      const hidden = o === 1 || (o === 2 && Math.hypot(x - c - 0.5, y - r - 0.5) < RING);
      const kind = !inside || hidden ? 0 : map.terrainAt(c, r) === TERRAIN.path ? CROSS : 1;
      if (kind !== cur) {
        if (cur > 0) iv.push(start, d, cur);
        cur = kind;
        start = d;
      }
    }
    if (cur > 0) iv.push(start, len, cur);
    // POLISH 5: a link at a cableway is a cable in the air (it also skips the slope, sim/logistics.js cableSegments)
    const cable = a.type === 'cableway' || b.type === 'cableway';
    const w = { i: list.length, key, a: ia, b: ib, ax, ay, ux, uy, len, iv, stage: state.ways[key], cable };
    list.push(w);
    byPair.set(pairCode(ia, ib), w);
  }
  if (geo.state !== state) {
    // A new or loaded match: today's stages stand, nothing grows.
    seen.clear();
    grows.clear();
    for (const w of list) seen.set(w.key, w.stage);
  }
  geo = { state, netRev: state.netRev, rev: waysRev(state), list, byPair };
}

function noteGrowth(state, now) {
  for (const w of geo.list) {
    const was = seen.get(w.key);
    if (was !== undefined && w.stage > was && grows.size < W.growMax) {
      grows.set(w.key, { from: was, t0: now, rev: wayFrom(state, w.key) === w.b });
    }
    seen.set(w.key, w.stage);
  }
}

// ---------- ways ----------
/**
 * ctx carries the camera transform of the frame (render.js draw), T = tile px, zoom = camera zoom,
 * now = seconds (view clock), netView = the network view is shown (render.js draws the links then, not the ways).
 */
export function drawWays(ctx, state, T, zoom, now, netView) {
  drawWayLines(ctx, state, T, zoom, now, netView);
  drawWayCarts(ctx, state, T, zoom, now);
}

/** Carriers on the ways (layer 8, over the buildings): main.js after renderer.draw. */
export function drawWayCarts(ctx, state, T, zoom, now) {
  if (waysOn(state)) drawCarts(ctx, state, T, zoom, now);
}

/** The ways themselves (ART layer 5, under the buildings): render.js before drawBuildings. */
export function drawWayLines(ctx, state, T, zoom, now, netView) {
  if (!waysOn(state)) return;
  if (geo.state !== state || geo.netRev !== state.netRev || geo.rev !== waysRev(state)) {
    const fresh = geo.state !== state;
    rebuild(state);
    if (!fresh) noteGrowth(state, now);
  }
  const px = 1 / zoom;
  ctx.save();
  ctx.lineCap = 'round';
  if (!netView) {
    for (const w of geo.list) {
      const dim = state.locks?.includes(w.key) || (state.cuts?.[w.key] ?? 0) > 0 ? DIM : 1;
      const g = grows.get(w.key);
      if (g) {
        const f = Math.min(1, (now - g.t0) / W.grow);
        const e = f < 0.5 ? 2 * f * f : 1 - 2 * (1 - f) * (1 - f); // ease-in-out
        if (f >= 1) grows.delete(w.key);
        stroke(ctx, w, g.from, T, px, dim, 0, w.len);
        const head = e * w.len;
        const lo = g.rev ? w.len - head : 0;
        const hi = g.rev ? w.len : head;
        stroke(ctx, w, w.stage, T, px, dim, lo, hi);
        if (f < 1) {
          const d = g.rev ? lo : hi;
          ctx.fillStyle = WAY_COLORS.spark;
          ctx.beginPath(); ctx.arc((w.ax + w.ux * d) * T, (w.ay + w.uy * d) * T, Math.max(0.08 * T, 3 * px), 0, TAU); ctx.fill();
        }
      } else stroke(ctx, w, w.stage, T, px, dim, 0, w.len);
    }
  }
  ctx.restore();
}

/** One way in `stage`, only the part between lo and hi (tiles from a). */
function stroke(ctx, w, stage, T, px, dim, lo, hi) {
  if (w.cable) { cableLine(ctx, w, stage, T, px, dim, lo, hi); return; }
  const iv = w.iv;
  for (let i = 0; i < iv.length; i += 3) {
    const s = Math.max(iv[i], lo);
    const e = Math.min(iv[i + 1], hi);
    if (e - s < 0.05) continue;
    ctx.globalAlpha = dim * iv[i + 2];
    const x0 = (w.ax + w.ux * s) * T, y0 = (w.ay + w.uy * s) * T;
    const x1 = (w.ax + w.ux * e) * T, y1 = (w.ay + w.uy * e) * T;
    if (stage === 0) {
      ctx.setLineDash([5 * px, 7 * px]);
      ctx.strokeStyle = WAY_COLORS.path;
      ctx.lineWidth = 1.5 * px;
      line(ctx, x0, y0, x1, y1);
      ctx.setLineDash([]);
    } else if (stage === 1) {
      ctx.strokeStyle = WAY_COLORS.roadEdge;
      ctx.lineWidth = 5 * px;
      line(ctx, x0, y0, x1, y1);
      ctx.strokeStyle = WAY_COLORS.road;
      ctx.lineWidth = 3 * px;
      line(ctx, x0, y0, x1, y1);
    } else {
      rails(ctx, w, s, e, T, px);
    }
  }
  ctx.globalAlpha = 1;
}

/**
 * POLISH 5 „Seilbahn ≈ Depot (kein Seil)“: a cable link is no road. Its shadow lies on the ground (offset like the
 * building shadows), the cable hangs over it in steel, a mast stands every CONFIG.ways.cable.mast tiles. Stage ≥ 1 adds
 * the second (hauling) cable. The cable is not hidden over the enemy path (it hangs in the air), only a bit lighter.
 */
function cableLine(ctx, w, stage, T, px, dim, lo, hi) {
  const C = W.cable;
  const iv = w.iv;
  const nx = -w.uy, ny = w.ux;
  ctx.lineCap = 'round';
  for (let i = 0; i < iv.length; i += 3) {
    const s = Math.max(iv[i], lo);
    const e = Math.min(iv[i + 1], hi);
    if (e - s < 0.05) continue;
    const a = dim * Math.max(iv[i + 2], C.overPath);
    const x0 = (w.ax + w.ux * s) * T, y0 = (w.ay + w.uy * s) * T;
    const x1 = (w.ax + w.ux * e) * T, y1 = (w.ay + w.uy * e) * T;
    const sx = C.shadow[0] * T, sy = C.shadow[1] * T;
    ctx.globalAlpha = a * C.shadowA;
    ctx.strokeStyle = WAY_COLORS.cableShadow;
    ctx.lineWidth = Math.max(2 * px, C.width * 2 * T);
    line(ctx, x0 + sx, y0 + sy, x1 + sx, y1 + sy);
    ctx.globalAlpha = a;
    ctx.strokeStyle = WAY_COLORS.cable;
    ctx.lineWidth = Math.max(1.2 * px, C.width * T);
    if (stage >= 1) {
      const o = C.gap * T * 0.5;
      line(ctx, x0 + nx * o, y0 + ny * o, x1 + nx * o, y1 + ny * o);
      line(ctx, x0 - nx * o, y0 - ny * o, x1 - nx * o, y1 - ny * o);
    } else line(ctx, x0, y0, x1, y1);
  }
  // masts: never in the first or last C.end tiles (the rings carry the cable there)
  const n = Math.floor((w.len - 2 * C.end) / C.mast);
  if (n < 1) { ctx.globalAlpha = 1; return; }
  const step = (w.len - 2 * C.end) / (n + 1);
  for (let j = 1; j <= n; j++) {
    const d = C.end + step * j;
    if (d < lo || d > hi) continue;
    const x = (w.ax + w.ux * d) * T, y = (w.ay + w.uy * d) * T;
    const half = C.mastW * T * 0.5;
    ctx.globalAlpha = dim;
    ctx.strokeStyle = WAY_COLORS.cableShadow;
    ctx.lineWidth = Math.max(2 * px, 0.06 * T);
    line(ctx, x, y, x + C.shadow[0] * T, y + C.shadow[1] * T); // the mast's shadow falls to the lower right
    ctx.strokeStyle = WAY_COLORS.mast;
    ctx.lineWidth = Math.max(1.5 * px, 0.05 * T);
    line(ctx, x - nx * half, y - ny * half, x + nx * half, y + ny * half); // crossbar under the cable(s)
    ctx.fillStyle = WAY_COLORS.brass;
    ctx.beginPath(); ctx.arc(x, y, Math.max(2 * px, C.head * T), 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function line(ctx, x0, y0, x1, y1) {
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
}

/** ART C1 stage 2: bed, sleepers every 0.25 tiles, two brass rails 0.14 tiles apart. */
function rails(ctx, w, s, e, T, px) {
  const nx = -w.uy, ny = w.ux; // normal
  const x0 = (w.ax + w.ux * s) * T, y0 = (w.ay + w.uy * s) * T;
  const x1 = (w.ax + w.ux * e) * T, y1 = (w.ay + w.uy * e) * T;
  ctx.lineCap = 'butt';
  ctx.strokeStyle = WAY_COLORS.bed;
  ctx.lineWidth = 0.26 * T;
  line(ctx, x0, y0, x1, y1);
  ctx.strokeStyle = WAY_COLORS.sleeper;
  ctx.lineWidth = Math.max(2 * px, 0.04 * T);
  const half = 0.12 * T;
  ctx.beginPath();
  for (let d = Math.ceil(s / 0.25) * 0.25; d <= e; d += 0.25) {
    const x = (w.ax + w.ux * d) * T, y = (w.ay + w.uy * d) * T;
    ctx.moveTo(x - nx * half, y - ny * half);
    ctx.lineTo(x + nx * half, y + ny * half);
  }
  ctx.stroke();
  ctx.strokeStyle = WAY_COLORS.rail;
  ctx.lineWidth = Math.max(1.5 * px, 0.025 * T);
  const o = 0.07 * T;
  ctx.beginPath();
  ctx.moveTo(x0 + nx * o, y0 + ny * o); ctx.lineTo(x1 + nx * o, y1 + ny * o);
  ctx.moveTo(x0 - nx * o, y0 - ny * o); ctx.lineTo(x1 - nx * o, y1 - ny * o);
  ctx.stroke();
  ctx.lineCap = 'round';
}

// ---------- carriers ----------
// Per frame, grown once (no allocation in the loop): position (canvas px), direction, stage, way and distance on it.
let cap = 0;
let X, Y, UX, UY, ST, CNT, WAY, AL, LEAD, LEFT;
function grow(n) {
  cap = Math.max(64, n * 2);
  X = new Float32Array(cap); Y = new Float32Array(cap); UX = new Float32Array(cap); UY = new Float32Array(cap);
  ST = new Uint8Array(cap); CNT = new Uint16Array(cap); WAY = new Int32Array(cap); AL = new Float32Array(cap);
  LEAD = new Uint8Array(cap); LEFT = new Float32Array(cap);
}

/** ART C2: basket (stage 0, render.js look), mine cart (1), train = locomotive + wagons (2). */
function drawCarts(ctx, state, T, zoom, now) {
  const list = state.carriers;
  const n = list.length;
  if (!n) return;
  if (n > cap) grow(n);
  const px = 1 / zoom;
  for (let i = 0; i < n; i++) {
    const k = list[i];
    // segment of the polyline the carrier is on
    const p = k.pts;
    let rest = k.d;
    let seg = 1;
    let sx = p[0], sy = p[1], ex = p[0], ey = p[1], len = 0, t = 1;
    for (; seg < p.length / 2; seg++) {
      sx = p[seg * 2 - 2]; sy = p[seg * 2 - 1]; ex = p[seg * 2]; ey = p[seg * 2 + 1];
      len = Math.hypot(ex - sx, ey - sy);
      if (rest <= len || seg === p.length / 2 - 1) { t = len > 0 ? Math.min(1, rest / len) : 1; break; }
      rest -= len;
    }
    X[i] = (sx + (ex - sx) * t) * T;
    Y[i] = (sy + (ey - sy) * t) * T;
    UX[i] = len > 0 ? (ex - sx) / len : 1;
    UY[i] = len > 0 ? (ey - sy) / len : 0;
    LEFT[i] = len * (1 - t);
    let stage = 0;
    WAY[i] = -1;
    if (k.w && zoom >= W.minZoom && seg < k.w.length) {
      const w = geo.byPair.get(pairCode(k.w[seg - 1], k.w[seg]));
      if (w) {
        stage = w.cable ? 3 : w.stage; // 3 = gondola on a cable (POLISH 5)
        WAY[i] = w.i;
        AL[i] = (X[i] / T - w.ax) * w.ux + (Y[i] / T - w.ay) * w.uy; // distance from a along the way
      }
    }
    ST[i] = stage;
  }
  // Trains: a carrier on rails leads when no other carrier on the same way and in the same direction is close ahead.
  for (let i = 0; i < n; i++) {
    LEAD[i] = 0;
    if (ST[i] !== 2) continue;
    let lead = 1;
    for (let j = 0; j < n && lead; j++) {
      if (j === i || ST[j] !== 2 || WAY[j] !== WAY[i] || UX[i] * UX[j] + UY[i] * UY[j] < 0) continue;
      const ahead = ((X[j] - X[i]) * UX[i] + (Y[j] - Y[i]) * UY[i]) / T;
      if (ahead > 0 && ahead < W.trainGap) lead = 0;
    }
    LEAD[i] = lead;
  }
  const size = T * A.carrierToken;
  mergeTokens(X, Y, n, size * A.tokenMerge, CNT);
  ctx.save();
  // Basket tails (render.js look) under everything else.
  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = T * 0.12;
  for (let i = 0; i < n; i++) {
    if (ST[i] !== 0 || !CNT[i]) continue;
    const tl = Math.min(A.carrierTail, list[i].d) * T;
    ctx.strokeStyle = THEME.goods[list[i].good];
    line(ctx, X[i] - UX[i] * tl, Y[i] - UY[i] * tl, X[i], Y[i]);
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < n; i++) {
    if (!CNT[i]) continue;
    const k = list[i];
    if (ST[i] === 0) ctx.drawImage(goodToken(k.good), X[i] - size / 2, Y[i] - size / 2, size, size);
    else if (ST[i] === 3) gondola(ctx, k.good, X[i], Y[i], T, px);
    else {
      if (ST[i] === 2 && LEAD[i]) loco(ctx, X[i], Y[i], UX[i], UY[i], LEFT[i], k.id, T, px, now);
      cart(ctx, k.good, X[i], Y[i], UX[i], UY[i], T, px, zoom);
    }
    if (CNT[i] > 1) count(ctx, X[i] + size * 0.42, Y[i] - size * 0.42, size * 0.26, CNT[i]);
  }
  ctx.restore();
}

/** ART C2 Lore: 0.40 × 0.28 tiles, turned with the travel direction, brass rim; the goods icon upright in the middle. */
function cart(ctx, good, x, y, ux, uy, T, px, zoom) {
  const w = 0.4 * T, h = 0.28 * T;
  ctx.save();
  ctx.translate(x, y);
  ctx.transform(ux, uy, -uy, ux, 0, 0);
  if (zoom >= 1.5) {
    ctx.fillStyle = WAY_COLORS.wheel;
    for (const sx of [-0.12, 0.12]) for (const sy of [-0.15, 0.15]) { ctx.beginPath(); ctx.arc(sx * T, sy * T, 0.035 * T, 0, TAU); ctx.fill(); }
  }
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 0.05 * T);
  ctx.fillStyle = WAY_COLORS.cart;
  ctx.fill();
  ctx.lineWidth = 1.5 * px;
  ctx.strokeStyle = WAY_COLORS.brass;
  ctx.stroke();
  ctx.restore();
  const s = Math.max(0.22 * T, 11 * px);
  ctx.drawImage(iconSprite(good), x - s / 2, y - s / 2, s, s);
}

/**
 * POLISH 5: gondola on a cable – it hangs upright (not turned with the cable): a hanger from the cable, a brass roof
 * bar and a dark cabin with the goods icon. Its shadow lies on the ground like the cable's.
 */
function gondola(ctx, good, x, y, T, px) {
  const G = W.cable.gondola;
  const w = G.w * T, h = G.h * T, drop = G.drop * T;
  const top = y + drop;
  ctx.globalAlpha = W.cable.shadowA;
  ctx.fillStyle = WAY_COLORS.cableShadow;
  ctx.beginPath();
  ctx.roundRect(x - w / 2 + W.cable.shadow[0] * T, top + W.cable.shadow[1] * T, w, h, 0.05 * T);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = WAY_COLORS.cable;
  ctx.lineWidth = Math.max(1.2 * px, 0.03 * T);
  line(ctx, x, y, x, top);
  ctx.beginPath();
  ctx.roundRect(x - w / 2, top, w, h, 0.05 * T);
  ctx.fillStyle = WAY_COLORS.cart;
  ctx.fill();
  ctx.lineWidth = 1.5 * px;
  ctx.strokeStyle = WAY_COLORS.brass;
  ctx.stroke();
  ctx.fillStyle = WAY_COLORS.brass;
  ctx.fillRect(x - w * 0.6, top - Math.max(1.5 * px, 0.04 * T), w * 1.2, Math.max(1.5 * px, 0.04 * T)); // roof bar
  const s = Math.max(0.2 * T, 10 * px);
  ctx.drawImage(iconSprite(good), x - s / 2, top + h / 2 - s / 2, s, s);
}

/** ART C2 Zug: locomotive ahead of the first wagon (copper, brass boiler, chimney, a steam puff every 1.2 s). */
function loco(ctx, x, y, ux, uy, left, id, T, px, now) {
  const off = 0.2 + 0.06 + 0.18; // half wagon + gap + half locomotive (tiles)
  // The locomotive drives into the depot first: it fades on the last tiles of the way.
  const fade = Math.max(0, Math.min(1, (left - off + 0.18) / 0.36));
  if (fade <= 0) return;
  const cx = x + ux * off * T, cy = y + uy * off * T;
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(cx, cy);
  ctx.transform(ux, uy, -uy, ux, 0, 0);
  ctx.beginPath();
  ctx.roundRect(-0.18 * T, -0.13 * T, 0.36 * T, 0.26 * T, 0.05 * T);
  ctx.fillStyle = WAY_COLORS.loco;
  ctx.fill();
  ctx.lineWidth = 1.5 * px;
  ctx.strokeStyle = WAY_COLORS.wheel;
  ctx.stroke();
  ctx.fillStyle = WAY_COLORS.brass;
  ctx.beginPath(); ctx.arc(0.06 * T, 0, 0.07 * T, 0, TAU); ctx.fill();
  ctx.fillStyle = WAY_COLORS.wheel;
  ctx.beginPath(); ctx.arc(0.11 * T, 0, 0.025 * T, 0, TAU); ctx.fill();
  ctx.restore();
  // Steam: grows 0.06 → 0.16 tiles over puffLife, fades 0.3 → 0, drifts back and a bit to the right (wind).
  const ph = (now + id * 0.37) % W.puff;
  if (ph < W.puffLife) {
    const f = ph / W.puffLife;
    const sx = cx + ux * 0.11 * T - ux * f * 0.2 * T + f * 0.12 * T;
    const sy = cy + uy * 0.11 * T - uy * f * 0.2 * T - f * 0.1 * T;
    softPuff(ctx, sx, sy, (0.03 + 0.05 * f) * T * 1.4, 0.3 * (1 - f) * fade, THEME.fx.steam); // ART F1: soft edge
  }
}

function count(ctx, bx, by, r, c) {
  ctx.fillStyle = THEME.brass;
  ctx.beginPath(); ctx.arc(bx, by, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = THEME.outline; ctx.lineWidth = Math.max(1, r * 0.2); ctx.stroke();
  ctx.fillStyle = THEME.ink;
  ctx.font = `800 ${Math.round(r * 1.5)}px ${THEME.font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(c), bx, by + r * 0.08);
  ctx.textBaseline = 'alphabetic';
}

// Goods icon without the round chip (cart load), drawn once per good.
const ICON = 40;
const icons = new Map();
function iconSprite(good) {
  let c = icons.get(good);
  if (!c) {
    c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(ICON, ICON) : document.createElement('canvas');
    c.width = ICON; c.height = ICON;
    drawGoodIcon(c.getContext('2d'), good, ICON / 2, ICON / 2, ICON * 0.95, true);
    icons.set(good, c);
  }
  return c;
}
