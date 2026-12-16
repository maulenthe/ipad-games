// ART AF „Gebirge bei Tag“ (Art 15.12.): „Der Pass ist eine Stufe im Land: oben die Kante aus Fels, darunter Geröll,
// im Tal Latschen.“ Shared drawings for the terrain cache of mountainDay: rock blocks (the slope edge AF1, rock heads
// on the domes AF2, boulders AF3), scree (AF1, the foot of the massif AF4), dwarf pines (AF3). The pieces of AF2/AF3
// are scenery pieces (sceneryview.js: a building hides them). Places come from a view hash, never from a grid.
import { TERRAIN } from './sim/map.js';
import { onLandmark, landmarkOf } from './sim/landmark.js';
import { THEME } from './theme.js';

/** Stable pseudo-random number in [0, 1) per tile and key (render only, no game RNG). */
export function tileHash(col, row, k) {
  let x = (Math.imul(col + 101, 374761393) + Math.imul(row + 37, 668265263) + Math.imul(k + 7, 362437)) | 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

/**
 * ART U1 domes (chapter II): centres of a free 3 × 3 ground area, ≥ 2 tiles from path, bridge, water, slope and the
 * peak, at least `f.apart` tiles apart, at most `f.max`; the order comes from the tile hash (the same map always gets
 * the same domes). The open pit (map.terraces) has its own relief: no domes.
 */
export function domeSpots(map, f) {
  if (map.terraces) return [];
  const slope = (c, r) => (map.slopes ?? []).some(([c0, r0, w, h]) => c >= c0 && r >= r0 && c < c0 + w && r < r0 + h);
  const cand = [];
  for (let r = 2; r < map.rows - 2; r++) {
    for (let col = 2; col < map.cols - 2; col++) {
      let ok = true;
      for (let dr = -2; dr <= 2 && ok; dr++) {
        for (let dc = -2; dc <= 2 && ok; dc++) {
          const t = map.terrainAt(col + dc, r + dr);
          if (t === TERRAIN.path || t === TERRAIN.bridge || t === TERRAIN.water || slope(col + dc, r + dr) || onLandmark(map, col + dc, r + dr)) ok = false;
          else if (Math.abs(dc) <= 1 && Math.abs(dr) <= 1 && t !== TERRAIN.ground) ok = false;
        }
      }
      if (ok) cand.push({ col, row: r, h: tileHash(col, r, 61) });
    }
  }
  cand.sort((a, b) => a.h - b.h);
  const out = [];
  for (const c of cand) {
    if (out.length >= f.max) break;
    if (out.some((o) => Math.hypot(o.col - c.col, o.row - c.row) < f.apart)) continue;
    out.push(c);
  }
  return out;
}

/** Outer radius of a dome in tiles (drawDomes; AF2 sets pines on its lower right ring). */
export function domeRadius(col, row, f) {
  return f.radius[0] + tileHash(col, row, 62) * (f.radius[1] - f.radius[0]);
}

const lerp = (a, b, t) => a + (b - a) * t;

/**
 * Outline of one rock block: an irregular pentagon around (cx, cy) px, `len` px along `dir` (unit vector), `deep` px
 * across it; h(k) gives the stable jitter. Returns [[x, y] …].
 */
export function rockOutline(cx, cy, len, deep, dir, h) {
  const [ax, ay] = dir;
  const [nx, ny] = [-ay, ax];
  const local = [
    [-0.5, -0.35 + 0.2 * h(1)], [-0.1 + 0.2 * h(2), -0.5], [0.5, -0.3 + 0.2 * h(3)],
    [0.4 + 0.1 * h(4), 0.5], [-0.35 + 0.15 * h(5), 0.45 + 0.05 * h(6)],
  ];
  return local.map(([u, v]) => [cx + ax * u * len + nx * v * deep, cy + ay * u * len + ny * v * deep]);
}

function trace(g, pts, dx = 0, dy = 0) {
  g.moveTo(pts[0][0] + dx, pts[0][1] + dy);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0] + dx, pts[i][1] + dy);
  g.closePath();
}

/**
 * Rock blocks in three passes (Q3): the cast shadow `R.drop` tiles to the bottom right, the face, a light edge 1 px on
 * every side that faces the light (top left).
 */
export function drawRocks(g, blocks, T, R) {
  if (!blocks.length) return;
  if (R.shadow) { // a scenery piece gets its shadow from the scenery's own shadow pass
    g.fillStyle = R.shadow;
    g.beginPath();
    for (const b of blocks) trace(g, b, R.drop[0] * T, R.drop[1] * T);
    g.fill();
  }
  g.fillStyle = R.fill;
  g.beginPath();
  for (const b of blocks) trace(g, b);
  g.fill();
  if (!R.light) return;
  g.strokeStyle = R.light;
  g.lineWidth = 1;
  g.beginPath();
  for (const b of blocks) {
    const cx = b.reduce((s, p) => s + p[0], 0) / b.length;
    const cy = b.reduce((s, p) => s + p[1], 0) / b.length;
    for (let i = 0; i < b.length; i++) {
      const [x0, y0] = b[i];
      const [x1, y1] = b[(i + 1) % b.length];
      // outward side: its middle lies away from the centre; lit when it faces up and left
      const mx = (x0 + x1) / 2 - cx;
      const my = (y0 + y1) / 2 - cy;
      if (mx + my < 0) { g.moveTo(x0, y0); g.lineTo(x1, y1); }
    }
  }
  g.stroke();
}

/** Scree stones [x, y, r] px as one fill (S.color @ S.alpha). */
export function drawStones(g, stones, S) {
  if (!stones.length) return;
  g.globalAlpha = S.alpha;
  g.fillStyle = S.color;
  g.beginPath();
  for (const [x, y, r] of stones) { g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2); }
  g.fill();
  g.globalAlpha = 1;
}

/**
 * Scree in a band: `breadth` tiles along the edge, `S.depth` tiles downhill from it. at(u, v) → [col, row] in tiles
 * (u downhill, v along the edge). Density falls from S.top to S.bottom stones per tile², the size from S.d[1] to S.d[0].
 * Stones on a path tile are left out. Returns [x, y, r] px.
 */
export function screeBand(map, breadth, at, T, S, seed) {
  const out = [];
  const slice = 0.25;
  for (let i = 0; i < breadth; i++) {
    for (let s = 0; s * slice < S.depth; s++) {
      const t = (s * slice) / S.depth;
      const want = lerp(S.top, S.bottom, t) * slice;
      const n = Math.floor(want + tileHash(i, s, seed));
      for (let k = 0; k < n; k++) {
        const u = (s + tileHash(i, s, seed + 10 + k)) * slice;
        const v = i + tileHash(i, s, seed + 40 + k);
        const [c, r] = at(u, v);
        if (map.terrainAt(Math.floor(c), Math.floor(r)) === TERRAIN.path) continue;
        const d = lerp(S.d[1], S.d[0], u / S.depth) * (0.8 + 0.4 * tileHash(i, s, seed + 70 + k));
        out.push([c * T, r * T, (d * T) / 2]);
      }
    }
  }
  return out;
}

/**
 * Art 16.12., 19:37 (Bergpass rest AJ, `POLISH.md`): the top edge wanders across the fall line by up to ±`R.wander`
 * tiles – one value per tile along the edge, eased in between – so it runs as a grown edge, not as a wall in one column.
 * Returns the shift in tiles downhill (u) at v; 0 without `R.wander`.
 */
export function edgeWander(v, R) {
  if (!R.wander) return 0;
  const i = Math.floor(v);
  const m = (1 - Math.cos((v - i) * Math.PI)) / 2;
  const a = tileHash(i, 0, 31) * 2 - 1;
  const b = tileHash(i + 1, 0, 31) * 2 - 1;
  return R.wander * (a + (b - a) * m);
}

/** AF1: the rock blocks along the top edge of a slope, `R.every` tiles apart on average (never a fixed step). */
export function edgeBlocks(map, breadth, at, along, T, R) {
  const out = [];
  for (let i = 0, v = R.every * tileHash(0, 0, 3); v < breadth; i++) {
    const h = (k) => tileHash(i, k, 5);
    const len = lerp(R.len[0], R.len[1], h(7));
    const deep = lerp(R.depth[0], R.depth[1], h(8));
    const shift = edgeWander(v + len / 2, R);
    const [c, r] = at(deep / 2 - R.over + shift, v + len / 2);
    v += R.every * (0.7 + 0.6 * h(9));
    if (map.terrainAt(Math.floor(c), Math.floor(r)) === TERRAIN.path) continue;
    out.push(rockOutline(c * T, r * T, len * T, deep * T, along, h));
    // POLISH AF rest (ART AJ2): every other block gets a shorter one `row2.down` tiles downhill, after it – two staggered rows
    if (!R.row2 || i % 2) continue;
    const len2 = lerp(R.row2.len[0], R.row2.len[1], h(10));
    const [c2, r2] = at(deep / 2 - R.over + R.row2.down + edgeWander(v - len2 / 2, R), v - len2 / 2);
    if (map.terrainAt(Math.floor(c2), Math.floor(r2)) !== TERRAIN.path) out.push(rockOutline(c2 * T, r2 * T, len2 * T, deep * T, along, (k) => h(k + 20)));
  }
  return out;
}

/** AF1 gullies: a slightly bent line downhill every `G.every` tiles (jittered). Returns [[x0, y0, cx, cy, x1, y1] …] px. */
export function gullies(map, breadth, at, T, G) {
  const out = [];
  for (let i = 0, v = G.every * (0.3 + 0.4 * tileHash(1, 0, 11)); v < breadth; i++) {
    const h = (k) => tileHash(i, k, 13);
    const len = lerp(G.len[0], G.len[1], h(1));
    const bend = (h(2) - 0.5) * 2 * G.bend;
    const p0 = at(G.from, v);
    const pc = at(G.from + len / 2, v + bend);
    const p1 = at(G.from + len, v + bend * 0.3);
    v += G.every * (0.75 + 0.5 * h(3));
    if ([p0, p1].some(([c, r]) => map.terrainAt(Math.floor(c), Math.floor(r)) === TERRAIN.path)) continue;
    out.push([p0[0] * T, p0[1] * T, pc[0] * T, pc[1] * T, p1[0] * T, p1[1] * T]);
  }
  return out;
}

/** AF4: a fan of scree at the foot of the massif – centre x, foot y (px), `half` px wide at the top, S.depth tiles deep. */
export function screeFan(cx, y, half, T, S, seed) {
  const out = [];
  const slice = 0.25;
  for (let s = 0; s * slice < S.depth; s++) {
    const t = (s * slice) / S.depth;
    const w = half * (1 - 0.45 * t); // the fan narrows downhill
    const n = Math.floor(lerp(S.top, S.bottom, t) * slice * ((2 * w) / T) + tileHash(s, 0, seed));
    for (let k = 0; k < n; k++) {
      const u = (s + tileHash(s, k, seed + 1)) * slice;
      const x = cx + (tileHash(s, k, seed + 2) * 2 - 1) * w;
      const d = lerp(S.d[1], S.d[0], u / S.depth) * (0.8 + 0.4 * tileHash(s, k, seed + 3));
      out.push([x, y + u * T, (d * T) / 2]);
    }
  }
  return out;
}

/** Tile distance of (col, row) in front of the foot of a slope (downhill of its bottom edge), or −1 beside it. */
function footDistance(map, [c0, r0, w, h], col, row) {
  const [fx, fy] = map.slopeFall ?? [0, 1];
  const x = col + 0.5;
  const y = row + 0.5;
  if (fx) return row >= r0 && row < r0 + h ? (fx < 0 ? c0 - x : x - c0 - w) : -1;
  return col >= c0 && col < c0 + w ? (fy < 0 ? r0 - y : y - r0 - h) : -1;
}

/**
 * ART AF2 + AF3 (+ the pines in front of the massif, AF4): the pieces of the mountain by day as scenery pieces
 * { col, row, kind, n, dx, dy }. isFree(col, row) = free scenery tile (ground, off the path, no other piece).
 * Rock head on each dome centre; 2–3 pines on its lower right ring; one group in front of the massif; groups of 4–9
 * pines on free ground (the foot of the slope first), ≥ `groupGap` tiles apart, at most `groups` in all; boulders
 * (single or a pair), at most `boulders`. Pines and boulders keep `forestGap` tiles (Chebyshev) to a forest field and
 * stay outside `hqGap` tiles around the HQ.
 */
export function landPieces(map, isFree) {
  const A = THEME.mountainArt.land;
  const f = THEME.biomes.mountainDay.feature;
  const out = [];
  const used = new Set();
  const groups = [];
  const domes = domeSpots(map, f);
  const hq = map.hq;
  const nearForest = (c, r) => {
    for (let dr = -A.forestGap; dr <= A.forestGap; dr++) {
      for (let dc = -A.forestGap; dc <= A.forestGap; dc++) if (map.terrainAt(c + dc, r + dr) === TERRAIN.forest) return true;
    }
    return false;
  };
  const onSlope = (c, r) => (map.slopes ?? []).some(([c0, r0, w, h]) => c >= c0 - 1 && r >= r0 - 1 && c <= c0 + w && r <= r0 + h);
  const nearHq = (c, r) => hq && c >= hq.col - A.hqGap && c < hq.col + 2 + A.hqGap && r >= hq.row - A.hqGap && r < hq.row + 2 + A.hqGap;
  const ok = (c, r) => isFree(c, r) && !used.has(r * map.cols + c) && !nearForest(c, r) && !onSlope(c, r) && !nearHq(c, r)
    && !onLandmark(map, c, r);
  const put = (p) => { used.add(p.row * map.cols + p.col); out.push({ window: false, group: -1, wild: true, dx: 0, dy: 0, ...p }); };
  const pines = (x, y, n) => { // a group centred on the tile point (x, y)
    const col = Math.floor(x);
    const row = Math.floor(y);
    if (groups.length >= A.groups || !ok(col, row) || groups.some(([gx, gy]) => Math.hypot(gx - x, gy - y) < A.groupGap)) return;
    groups.push([x, y]);
    put({ col, row, kind: 'latsche', n, dx: x - col - 0.5, dy: y - row - 0.5 });
  };
  for (const d of domes) { // AF2
    if (isFree(d.col, d.row)) put({ col: d.col, row: d.row, kind: 'rockhead', n: 3 + (tileHash(d.col, d.row, 81) < 0.5 ? 0 : 1) });
    const k = domeRadius(d.col, d.row, f) * Math.SQRT1_2;
    pines(d.col + 0.5 + k, d.row + 0.5 + k, 2 + (tileHash(d.col, d.row, 82) < 0.5 ? 0 : 1));
  }
  const mark = landmarkOf(map); // AF4: one group in front of the massif, below its scree fan
  if (mark?.kind === 'peak') pines(mark.col + mark.w / 2, mark.row + mark.h + A.massifGap, 4 + Math.floor(tileHash(mark.col, mark.row, 83) * 3));
  const cand = [];
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      if (!ok(c, r) || domes.some((d) => Math.hypot(d.col - c, d.row - r) < domeRadius(d.col, d.row, f) + 0.5)) continue;
      const foot = (map.slopes ?? []).some((s) => { const d = footDistance(map, s, c, r); return d >= A.foot[0] && d <= A.foot[1]; });
      cand.push({ c, r, rank: (foot ? 0 : 1) + tileHash(c, r, 84) });
    }
  }
  cand.sort((a, b) => a.rank - b.rank);
  for (const { c, r } of cand) pines(c + 0.5, r + 0.5, 4 + Math.floor(tileHash(c, r, 85) * 6)); // AF3
  let stones = 0;
  const rocks = [];
  for (const { c, r } of cand.map((p) => ({ ...p, h: tileHash(p.c, p.r, 86) })).sort((a, b) => a.h - b.h)) {
    if (stones >= A.boulders) break;
    if (!ok(c, r) || groups.some(([gx, gy]) => Math.hypot(gx - c - 0.5, gy - r - 0.5) < A.boulderGap)
      || rocks.some(([x, y]) => Math.hypot(x - c, y - r) < A.boulderGap)) continue;
    const n = stones + 2 <= A.boulders && tileHash(c, r, 87) < A.pair ? 2 : 1;
    stones += n;
    rocks.push([c, r]);
    put({ col: c, row: r, kind: 'boulder', n });
  }
  return out;
}

/** AF2 rock head: n blocks (3–4) around the tile centre, Ø ≤ `head.size` tiles together. */
export function headBlocks(x, y, T, p) {
  const H = THEME.mountainArt.land.head;
  const h0 = (k) => tileHash(p.col, p.row, 90 + k);
  const out = [];
  for (let i = 0; i < p.n; i++) {
    const h = (k) => tileHash(p.col * 7 + i, p.row, 100 + k);
    const a = (i / p.n) * Math.PI * 2 + h0(1) * Math.PI;
    const len = lerp(H.len[0], H.len[1], h(1));
    const deep = lerp(H.depth[0], H.depth[1], h(2));
    const turn = h(3) * Math.PI;
    out.push(rockOutline(x + (0.5 + Math.cos(a) * H.spread) * T, y + (0.5 + Math.sin(a) * H.spread) * T, len * T, deep * T,
      [Math.cos(turn), Math.sin(turn)], h));
  }
  return out.sort((a, b) => a[0][1] - b[0][1]);
}

/** AF3 boulder(s): one or two blocks Ø `boulder.size` tiles, the second `boulder.pairGap` tiles to the bottom right. */
export function boulderBlocks(x, y, T, p) {
  const B = THEME.mountainArt.land.boulder;
  const out = [];
  for (let i = 0; i < p.n; i++) {
    const h = (k) => tileHash(p.col, p.row * 5 + i, 110 + k);
    const d = lerp(B.size[0], B.size[1], h(1)) * (i ? 0.7 : 1);
    const turn = h(2) * Math.PI;
    out.push(rockOutline(x + (0.5 + i * B.pairGap) * T, y + (0.45 + i * B.pairGap * 0.6) * T, d * T, d * T * 0.8,
      [Math.cos(turn), Math.sin(turn)], h));
  }
  return out;
}

/**
 * AF3 dwarf pines of a piece: crowns [x, y, r] px – n crowns in a tight cluster (each `gap` tiles from one before it),
 * around the tile centre + (dx, dy). Lower crowns come last (they overlap the ones behind).
 */
export function pineCrowns(x, y, T, p) {
  const P = THEME.mountainArt.land.latsche;
  const out = [];
  let cx = 0.5 + p.dx;
  let cy = 0.5 + p.dy;
  for (let i = 0; i < p.n; i++) {
    const h = (k) => tileHash(p.col, p.row * 11 + i, 120 + k);
    if (i) {
      const [bx, by] = out[Math.floor(h(1) * out.length)].slice(3);
      const a = h(2) * Math.PI * 2;
      const step = lerp(P.gap[0], P.gap[1], h(3));
      cx = bx + Math.cos(a) * step;
      cy = by + Math.sin(a) * step;
    }
    const r = (lerp(P.size[0], P.size[1], h(4)) / 2) * T;
    out.push([x + cx * T, y + cy * T, r, cx, cy]);
  }
  return out.map(([px, py, r]) => [px, py, r]).sort((a, b) => a[1] - b[1]);
}

/** Scenery drawings (x, y = tile corner px; L = the scenery colours – in the shadow pass only `body`). */
export const landDrawings = {
  rockhead: (g, x, y, T, L, C, p) => drawRocks(g, headBlocks(x, y, T, p), T, { fill: L.rock ?? L.body, light: L.rockLight }),
  boulder: (g, x, y, T, L, C, p) => drawRocks(g, boulderBlocks(x, y, T, p), T, { fill: L.rock ?? L.body, light: L.rockLight }),
  latsche: (g, x, y, T, L, C, p) => {
    for (const [cx, cy, r] of pineCrowns(x, y, T, p)) {
      g.fillStyle = L.pine ?? L.body;
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
      if (!L.pineLight) continue;
      g.fillStyle = L.pineLight; // the light spot on the top left of the crown
      g.beginPath(); g.arc(cx - r * 0.3, cy - r * 0.3, r * 0.4, 0, Math.PI * 2); g.fill();
    }
  },
};
