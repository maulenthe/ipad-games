// ART AF „Gebirge bei Tag“ (Art 15.12.): „Der Pass ist eine Stufe im Land: oben die Kante aus Fels, darunter Geröll,
// im Tal Latschen.“ Shared drawings for the terrain cache of mountainDay: rock blocks (the slope edge, AF1), scree
// stones (AF1, the foot of the massif AF4). Places come from a view hash, never from a grid; nothing per frame.
import { TERRAIN } from './sim/map.js';

/** Stable pseudo-random number in [0, 1) per (a, b, k) – render only, no game RNG. */
export function viewHash(a, b, k) {
  let x = (Math.imul(Math.floor(a * 97) + 131, 374761393) + Math.imul(b + 17, 668265263) + Math.imul(k + 29, 362437)) | 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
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
  g.fillStyle = R.shadow;
  g.beginPath();
  for (const b of blocks) trace(g, b, R.drop[0] * T, R.drop[1] * T);
  g.fill();
  g.fillStyle = R.fill;
  g.beginPath();
  for (const b of blocks) trace(g, b);
  g.fill();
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
      const n = Math.floor(want + viewHash(i, s, seed));
      for (let k = 0; k < n; k++) {
        const u = (s + viewHash(i, s, seed + 10 + k)) * slice;
        const v = i + viewHash(i, s, seed + 40 + k);
        const [c, r] = at(u, v);
        if (map.terrainAt(Math.floor(c), Math.floor(r)) === TERRAIN.path) continue;
        const d = lerp(S.d[1], S.d[0], u / S.depth) * (0.8 + 0.4 * viewHash(i, s, seed + 70 + k));
        out.push([c * T, r * T, (d * T) / 2]);
      }
    }
  }
  return out;
}

/** AF1: the rock blocks along the top edge of a slope, `R.every` tiles apart on average (never a fixed step). */
export function edgeBlocks(map, breadth, at, along, T, R) {
  const out = [];
  for (let i = 0, v = R.every * viewHash(0, 0, 3); v < breadth; i++) {
    const h = (k) => viewHash(i, k, 5);
    const len = lerp(R.len[0], R.len[1], h(7));
    const deep = lerp(R.depth[0], R.depth[1], h(8));
    const [c, r] = at(deep / 2 - R.over, v + len / 2);
    v += R.every * (0.7 + 0.6 * h(9));
    if (map.terrainAt(Math.floor(c), Math.floor(r)) === TERRAIN.path) continue;
    out.push(rockOutline(c * T, r * T, len * T, deep * T, along, h));
  }
  return out;
}

/** AF1 gullies: a slightly bent line downhill every `G.every` tiles (jittered). Returns [[x0, y0, cx, cy, x1, y1] …] px. */
export function gullies(map, breadth, at, T, G) {
  const out = [];
  for (let i = 0, v = G.every * (0.3 + 0.4 * viewHash(1, 0, 11)); v < breadth; i++) {
    const h = (k) => viewHash(i, k, 13);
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
    const n = Math.floor(lerp(S.top, S.bottom, t) * slice * ((2 * w) / T) + viewHash(s, 0, seed));
    for (let k = 0; k < n; k++) {
      const u = (s + viewHash(s, k, seed + 1)) * slice;
      const x = cx + (viewHash(s, k, seed + 2) * 2 - 1) * w;
      const d = lerp(S.d[1], S.d[0], u / S.depth) * (0.8 + 0.4 * viewHash(s, k, seed + 3));
      out.push([x, y + u * T, (d * T) / 2]);
    }
  }
  return out;
}
