// SL-054 Lebendiges Netz (probe): ways that grow with their traffic (ART.md C1) and the carriers on them as basket,
// mine cart or train (C2). Since v0.121.0 render.js draws the ways under the buildings (layer 5, drawWayLines) and
// main.js the carriers over them (layer 8, drawWayCarts). A way still ends at the tiles of a building and is dimmed
// where it crosses the enemy path (enemies stay readable).
// Every map draws them since v0.134.0 (a map with `ways: false` draws nothing here; render.js then draws its carriers).
import { CONFIG } from './config.js';
import { def } from './sim/network.js';
import { getMap, TERRAIN, riverOn } from './sim/map.js';
import { waysOn, waysRev, wayFrom } from './sim/ways.js';
import { goodToken, drawGoodIcon } from './icons.js';
import { mergeTokens } from './marks.js';
import { THEME, biomeOf } from './theme.js';
import { WAY_COLORS } from './way-theme.js';
import { softPuff } from './fxview.js';
import { ringGap, isRingNode } from './nodeview.js';
import { wayLine, pathLengths, pathAt, tracePath, HARD } from './waypath.js';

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
  const own = new Int32Array(cols * rows); // ART AI: building id + 1 per tile (a knee must not cross a foreign building)
  const byId = new Map();
  for (const b of state.buildings) {
    byId.set(b.id, b);
    const s = def(b.type).size;
    const mark = ringGap(b.type) === null ? 1 : 2; // ART I3: a way docks at the ring of a node, not at its tile edge
    for (let r = b.row; r < b.row + s; r++) for (let c = b.col; c < b.col + s; c++) if (c >= 0 && r >= 0 && c < cols && r < rows) { occ[r * cols + c] = mark; own[r * cols + c] = b.id + 1; }
  }
  const wet = riverOn(map, state); // like a delivery (sim/map.js supplyClear): a bend never crosses water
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
    const slen = Math.hypot(bx - ax, by - ay);
    if (slen < 0.5) continue;
    const ux = (bx - ax) / slen, uy = (by - ay) / slen;
    // ART AI: the 45° piece starts at the node end (depot, HQ); depot to depot or HQ stays straight (wayLine).
    const hubA = isHub(a.type), hubB = isHub(b.type);
    const blocked = (c, r) => c < 0 || r < 0 || c >= cols || r >= rows || (wet && map.wetAt(c, r)) ? HARD : own[r * cols + c] !== 0 && own[r * cols + c] !== ia + 1 && own[r * cols + c] !== ib + 1;
    const link = !!(def(a.type).depot && def(b.type).depot);
    const pts = wayLine(ax, ay, bx, by, link, hubA === hubB ? ia < ib : hubA, blocked, state.ways[key]);
    const L = pathLengths(pts);
    const len = L[L.length - 1];
    // Visible intervals [from, to, alpha] along the drawn line a → b: hidden on building tiles, dimmed on the enemy path.
    const iv = [];
    let cur = -1;
    let start = 0;
    for (let d = 0; d <= len + 1e-6; d += STEP) {
      pathAt(pts, L, d, P);
      const x = P.x, y = P.y;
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
    const w = { i: list.length, key, a: ia, b: ib, ax, ay, ux, uy, slen, pts, L, len, iv, stage: state.ways[key] };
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

const P = { x: 0, y: 0, ux: 1, uy: 0 }; // scratch point of pathAt (no allocation per frame)
const isHub = (type) => type === 'hq' || isRingNode(type);

/** ART AI: moveTo/lineTo of the drawn line between s and e (tiles along it), off px to its left, shifted by sx, sy px. */
function addLine(ctx, w, s, e, T, off = 0, sx = 0, sy = 0) {
  tracePath(ctx, w.pts, w.L, s, e, T, off, sx, sy);
}

/** ART AI: the drawn line of the way between two buildings (ids) – { pts, L, len } – or null (no living way there). */
export function wayShape(state, idA, idB) {
  return geo.state === state ? geo.byPair.get(pairCode(idA, idB)) ?? null : null;
}

/** One stroked line along the way between s and e (see addLine). */
function wline(ctx, w, s, e, T, off = 0, sx = 0, sy = 0) {
  ctx.beginPath(); addLine(ctx, w, s, e, T, off, sx, sy); ctx.stroke();
}

/** Cross strokes (sleepers, footprints) every `every` tiles between s and e: fn(x, y, nx, ny) in px with the local normal. */
function across(w, s, e, every, T, fn) {
  for (let t = Math.ceil(s / every) * every; t <= e; t += every) {
    pathAt(w.pts, w.L, t, P);
    fn(P.x * T, P.y * T, -P.uy, P.ux);
  }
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
  const look = getMap(state.mapId).look;
  snow = look === 'winterDay' ? THEME.winterArtDay.track : null; // ART W2
  day = biomeOf(look).way ?? null; // ART AA1
  dayShadow = biomeOf(look).shadow;
  ctx.save();
  ctx.lineCap = 'round';
  if (!netView) {
    for (const w of geo.list) {
      const cut = (state.cuts?.[w.key] ?? 0) > 0;
      const dim = cut || state.locks?.includes(w.key) ? DIM : 1;
      gap = cut && day ? day.cutGap / 2 : 0; // AA1: the bed is open over a cut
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
          ctx.fillStyle = day ? day.spark : WAY_COLORS.spark;
          pathAt(w.pts, w.L, d, P);
          ctx.beginPath(); ctx.arc(P.x * T, P.y * T, Math.max(0.08 * T, 3 * px), 0, TAU); ctx.fill();
        }
      } else stroke(ctx, w, w.stage, T, px, dim, 0, w.len);
    }
  }
  ctx.restore();
}

let snow = null; // ART W2: the track values on the winter day plate, else null
let day = null; // ART AA1: the way values by day (THEME.biomes.<look>.way), else null
let dayShadow = '';
let gap = 0; // half the open bed over a cut (tiles), 0 = none

/** One way in `stage`, only the part between lo and hi (tiles from a). */
function stroke(ctx, w, stage, T, px, dim, lo, hi) {
  const iv = w.iv;
  const g0 = w.len / 2 - gap, g1 = w.len / 2 + gap;
  for (let i = 0; i < iv.length; i += 3) {
    const s = Math.max(iv[i], lo);
    const e = Math.min(iv[i + 1], hi);
    if (e - s < 0.05) continue;
    const a = dim * iv[i + 2];
    if (gap > 0 && s < g1 && e > g0) {
      if (g0 - s >= 0.05) piece(ctx, w, stage, T, px, a, s, g0);
      if (e - g1 >= 0.05) piece(ctx, w, stage, T, px, a, g1, e);
    } else piece(ctx, w, stage, T, px, a, s, e);
  }
  ctx.globalAlpha = 1;
}

function piece(ctx, w, stage, T, px, a, s, e) {
  ctx.globalAlpha = a;
  if (snow) {
    snowTrack(ctx, w, stage, s, e, T, px);
    ctx.globalAlpha = a;
    if (stage === 0) return; // W2: the footprints are the path – a white dashed line vanishes on snow
  }
  if (day) dayWay(ctx, w, stage, s, e, T, px, a);
  else if (stage === 0) {
    ctx.setLineDash([5 * px, 7 * px]);
    ctx.strokeStyle = WAY_COLORS.path;
    ctx.lineWidth = 1.5 * px;
    wline(ctx, w, s, e, T);
    ctx.setLineDash([]);
  } else if (stage === 1) {
    ctx.strokeStyle = WAY_COLORS.roadEdge;
    ctx.lineWidth = 5 * px;
    wline(ctx, w, s, e, T);
    ctx.strokeStyle = WAY_COLORS.road;
    ctx.lineWidth = 3 * px;
    wline(ctx, w, s, e, T);
  } else {
    rails(ctx, w, s, e, T, px);
  }
}

/** ART AA1 by day: trodden path, dark dam with copper, gravel bed with brass rails – metal never on grass. */
function dayWay(ctx, w, stage, s, e, T, px, a) {
  if (stage === 0) {
    const P = day.path;
    ctx.globalAlpha = a * P.a;
    ctx.strokeStyle = P.color;
    ctx.lineWidth = Math.max(P.w * T, P.minPx * px);
    wline(ctx, w, s, e, T);
  } else if (stage === 1) {
    const D = day.dam;
    ctx.globalAlpha = a * D.a;
    ctx.strokeStyle = D.color;
    ctx.lineWidth = D.w * T;
    wline(ctx, w, s, e, T);
    ctx.globalAlpha = a;
    ctx.strokeStyle = D.metal;
    ctx.lineWidth = D.metalPx * px;
    wline(ctx, w, s, e, T);
  } else {
    const B = day.bed;
    const d = B.drop * T;
    ctx.lineCap = 'butt';
    ctx.strokeStyle = dayShadow; // Q3 drop shadow to the bottom right
    ctx.lineWidth = B.w * T;
    wline(ctx, w, s, e, T, 0, d, d);
    ctx.strokeStyle = B.color;
    wline(ctx, w, s, e, T);
    ctx.globalAlpha = a * B.edgeA;
    ctx.strokeStyle = B.edge;
    ctx.lineWidth = B.edgePx * px;
    const o = (B.w / 2) * T;
    ctx.beginPath();
    addLine(ctx, w, s, e, T, o); addLine(ctx, w, s, e, T, -o);
    ctx.stroke();
    ctx.globalAlpha = a;
    ctx.strokeStyle = B.sleeper;
    ctx.lineWidth = B.sleeperPx * px;
    const half = (B.sleeperLen / 2) * T;
    ctx.beginPath();
    across(w, s, e, B.every, T, (x, y, nx, ny) => { ctx.moveTo(x - nx * half, y - ny * half); ctx.lineTo(x + nx * half, y + ny * half); });
    ctx.stroke();
    ctx.strokeStyle = B.rail;
    ctx.lineWidth = B.railPx * px;
    const r = (B.apart / 2) * T;
    ctx.beginPath();
    addLine(ctx, w, s, e, T, r); addLine(ctx, w, s, e, T, -r);
    ctx.stroke();
    ctx.lineCap = 'round';
  }
  ctx.globalAlpha = a;
}

/** ART W2 „Spur im Schnee“: the track under a way of `stage` between s and e (tiles from a), at the current alpha. */
function snowTrack(ctx, w, stage, s, e, T, px) {
  const a = ctx.globalAlpha;
  if (stage === 0) {
    const F = snow.foot;
    ctx.globalAlpha = a * F.a;
    ctx.fillStyle = F.color;
    const r = (F.dia / 2) * T;
    const o = (F.apart / 2) * T;
    ctx.beginPath();
    across(w, s, e, F.step, T, (x, y, nx, ny) => {
      ctx.moveTo(x + nx * o + r, y + ny * o); ctx.arc(x + nx * o, y + ny * o, r, 0, TAU);
      ctx.moveTo(x - nx * o + r, y - ny * o); ctx.arc(x - nx * o, y - ny * o, r, 0, TAU);
    });
    ctx.fill();
  } else if (stage === 1) {
    const F = snow.furrow;
    ctx.strokeStyle = F.color;
    ctx.globalAlpha = a * F.a * 0.5; // soft edge
    ctx.lineWidth = F.w * T + 2 * F.soft * px;
    wline(ctx, w, s, e, T);
    ctx.globalAlpha = a * F.a;
    ctx.lineWidth = F.w * T;
    wline(ctx, w, s, e, T);
  } else {
    const B = snow.bed;
    ctx.lineCap = 'butt';
    ctx.globalAlpha = a * B.a;
    ctx.strokeStyle = B.color;
    ctx.lineWidth = B.w * T;
    wline(ctx, w, s, e, T);
    ctx.globalAlpha = a * B.wallA;
    ctx.strokeStyle = B.wall;
    ctx.lineWidth = B.wallW * px;
    const o = (B.w / 2) * T + (B.wallW / 2) * px;
    ctx.beginPath();
    addLine(ctx, w, s, e, T, o); addLine(ctx, w, s, e, T, -o);
    ctx.stroke();
    ctx.lineCap = 'round';
  }
  ctx.globalAlpha = a;
}

function line(ctx, x0, y0, x1, y1) {
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
}

/** ART C1 stage 2: bed, sleepers every 0.25 tiles, two brass rails 0.14 tiles apart. */
function rails(ctx, w, s, e, T, px) {
  ctx.lineCap = 'butt';
  ctx.strokeStyle = WAY_COLORS.bed;
  ctx.lineWidth = 0.26 * T;
  wline(ctx, w, s, e, T);
  ctx.strokeStyle = WAY_COLORS.sleeper;
  ctx.lineWidth = Math.max(2 * px, 0.04 * T);
  const half = 0.12 * T;
  ctx.beginPath();
  across(w, s, e, 0.25, T, (x, y, nx, ny) => { ctx.moveTo(x - nx * half, y - ny * half); ctx.lineTo(x + nx * half, y + ny * half); });
  ctx.stroke();
  ctx.strokeStyle = WAY_COLORS.rail;
  ctx.lineWidth = Math.max(1.5 * px, 0.025 * T);
  const o = 0.07 * T;
  ctx.beginPath();
  addLine(ctx, w, s, e, T, o); addLine(ctx, w, s, e, T, -o);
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
    if (k.w && seg < k.w.length) {
      const w = geo.byPair.get(pairCode(k.w[seg - 1], k.w[seg]));
      if (w) {
        if (zoom >= W.minZoom) { stage = w.stage; WAY[i] = w.i; }
        // ART AI2: at share t of the straight way, the carrier stands at share t of the drawn line and turns with it
        const share = Math.min(1, Math.max(0, ((X[i] / T - w.ax) * w.ux + (Y[i] / T - w.ay) * w.uy) / w.slen));
        AL[i] = share * w.len; // distance from a along the drawn line
        const dir = UX[i] * w.ux + UY[i] * w.uy < 0 ? -1 : 1;
        pathAt(w.pts, w.L, AL[i], P);
        X[i] = P.x * T; Y[i] = P.y * T; UX[i] = P.ux * dir; UY[i] = P.uy * dir;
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
    if (ST[i] === 0) {
      ctx.drawImage(goodToken(k.good), X[i] - size / 2, Y[i] - size / 2, size, size);
      if (day) {
        // ART AA2: a dark contour around a basket by day (light goods vanish on sage otherwise)
        ctx.strokeStyle = day.outline;
        ctx.lineWidth = px;
        ctx.beginPath(); ctx.arc(X[i], Y[i], size * 0.47, 0, TAU); ctx.stroke();
      }
    } else {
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
