// Winterfront (ART.md B3, chapter III): „Kalte Nacht, warme Lampen“. Static parts go into the cached terrain layer
// (render.js buildTerrainLayer): pines with snow caps, a frozen-clay path with wheel tracks and a ragged snow edge,
// ice with cracks, snow, a still gloss and a snow band at the shore. Live part (drawWinterLive, after the net light):
// the ice hole at every gas well with a cold flame that flickers only while the well works. B3.4: the snowed-in
// train at the map edge and snow fences beside the path.
// Pure parts (iceHoleOf, crackOf) are tested without a DOM.
import { THEME, biomeOf, mixHex } from './theme.js';
import { TERRAIN, gatesOf } from './sim/map.js';
import { tileHash } from './mountainview.js';
import { tileNoise } from './biomeview.js';
import { landmarkOf } from './sim/landmark.js';
import { drawShores } from './shoreview.js';

const TAU = Math.PI * 2;
let W = THEME.winterArt;

/** Probe „Wintertag“ (ART W1): the winter parts by day (THEME.winterArtDay) or by night. terrainview.js sets it per map. */
export function setWinterLook(day) {
  W = day ? THEME.winterArtDay : THEME.winterArt;
}
const I_EDGE = () => W.ice.pale.fill; // light edge of a thaw crack (the pale ice)

const isIce = (map, c, r) => map.terrainAt(c, r) === TERRAIN.water;

/**
 * The ice tile where a gas well drills (ART B3.2): the ice tile next to its footprint nearest to its centre, or null.
 * Returns { col, row } – the hole sits in the middle of that tile.
 */
export function iceHoleOf(map, b, size = 1) {
  let best = null;
  let bestD = Infinity;
  const cx = b.col + size / 2;
  const cy = b.row + size / 2;
  for (let r = b.row - 1; r <= b.row + size; r++) {
    for (let c = b.col - 1; c <= b.col + size; c++) {
      if (!isIce(map, c, r)) continue;
      const d = (c + 0.5 - cx) ** 2 + (r + 0.5 - cy) ** 2;
      if (d < bestD) { bestD = d; best = { col: c, row: r }; }
    }
  }
  return best;
}

/**
 * One crack per 3 × 3 block of ice (ART B3.2): 3–4 segments, each turned ±35° from the last, 0.8–1.4 tiles long
 * in total. Returns the points in tile units (or null when the block has no ice at its chosen tile).
 */
export function crackOf(map, c0, r0, seed = 0) {
  const c = c0 + Math.floor(tileNoise(c0, r0, 21 + seed) * 3);
  const r = r0 + Math.floor(tileNoise(c0, r0, 22 + seed) * 3);
  if (!isIce(map, c, r)) return null;
  const n = 3 + (tileNoise(c0, r0, 23 + seed) < 0.5 ? 0 : 1);
  const len = (0.8 + tileNoise(c0, r0, 24 + seed) * 0.6) * (seed ? 1.6 : 1); // QA 08.12.: later cracks run longer
  let a = tileNoise(c0, r0, 25 + seed) * TAU;
  let x = c + 0.2 + tileNoise(c0, r0, 26 + seed) * 0.6;
  let y = r + 0.2 + tileNoise(c0, r0, 27 + seed) * 0.6;
  const pts = [[x, y]];
  for (let i = 0; i < n; i++) {
    x += Math.cos(a) * (len / n);
    y += Math.sin(a) * (len / n);
    pts.push([x, y]);
    a += ((tileNoise(c0 + i, r0, 28 + seed) - 0.5) * 2 * 35 * Math.PI) / 180;
  }
  return pts;
}

/** 2–3 pines per forest tile (ART B3.1): dark triangle, snow cap on the top third, a short shadow to the bottom right. */
export function drawPines(g, col, r, T) {
  const P = W.pine;
  const n = tileNoise(col, r, 31) < 0.5 ? 2 : 3;
  const spots = n === 2 ? [[0.32, 0.4], [0.68, 0.66]] : [[0.28, 0.34], [0.72, 0.42], [0.46, 0.74]];
  for (const [ox, oy] of spots) {
    const s = P.size * T * (0.9 + tileNoise(col, r, 32 + ox * 10) * 0.25);
    const x = (col + ox + (tileNoise(col, r, 34 + oy * 10) - 0.5) * 0.1) * T;
    const y = (r + oy) * T;
    const top = y - s * 0.6;
    const foot = y + s * 0.4;
    // shadow (light from the top left)
    g.fillStyle = P.shadow;
    g.beginPath(); g.moveTo(x + s * 0.12, top + s * 0.12); g.lineTo(x + s * 0.62, foot + s * 0.1); g.lineTo(x - s * 0.3, foot + s * 0.1); g.closePath(); g.fill();
    g.fillStyle = P.color;
    g.beginPath(); g.moveTo(x, top); g.lineTo(x + s * 0.5, foot); g.lineTo(x - s * 0.5, foot); g.closePath(); g.fill();
    // snow cap: the top third of the triangle
    g.globalAlpha = P.cap;
    g.fillStyle = P.capColor;
    const k = 1 / 3;
    const cy = top + (foot - top) * k;
    g.beginPath(); g.moveTo(x, top); g.lineTo(x + s * 0.5 * k, cy); g.lineTo(x - s * 0.5 * k, cy); g.closePath(); g.fill();
    g.globalAlpha = 1;
  }
}

/**
 * A ragged snow band along a line: circles every 1/8 tile whose radius swings ±wobble twice per tile, filled once,
 * so the band has one even opacity (opaque colour from mixHex).
 */
function raggedBand(g, pts, T, half, color, seed) {
  g.fillStyle = color;
  g.beginPath();
  let run = seed;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const l = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.max(1, Math.ceil(l * 8));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const d = run + l * t;
      const r = (half + W.band.wobble * Math.sin(d * TAU * 2 + 0.7 * Math.sin(d * 3.1))) * T;
      const x = (x0 + (x1 - x0) * t) * T;
      const y = (y0 + (y1 - y0) * t) * T;
      g.moveTo(x + r, y);
      g.arc(x, y, r, 0, TAU);
    }
    run += l;
  }
  g.fill();
}

/** Path edge in snow (ART B3.1): a ragged band 0.10 tiles wide each side (under the path fill of 0.82 tiles). */
export function drawWinterPathEdge(g, lines, T, ground) {
  const B = W.band;
  const color = mixHex(ground, B.color, B.alpha);
  lines.forEach((pts, i) => raggedBand(g, pts, T, 0.41 + B.path, color, i * 1.7));
}

/** Two wheel tracks 0.18 tiles beside the middle of the path (ART B3.1), drawn after the path fill. */
// ART AE1: the gravel way of chapter II by day uses the same two tracks with its own values (K).
export function drawWinterTracks(g, lines, T, path, K = W.tracks) {
  const stroke = (pts, w, color) => {
    g.strokeStyle = color;
    g.lineWidth = w;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(pts[0][0] * T, pts[0][1] * T);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0] * T, pts[i][1] * T);
    g.stroke();
  };
  const track = mixHex(path, K.color, K.alpha);
  // A wide stroke in track colour, then a slightly narrower one in path colour: two lines remain at ±off.
  for (const pts of lines) stroke(pts, K.off * 2 * T + K.width, track);
  for (const pts of lines) stroke(pts, K.off * 2 * T - K.width, path);
  g.lineCap = 'butt';
}

/**
 * ART AN „Spuren fahren, sie liegen nicht“ (Art 17.12., chapter III by day): runner tracks of sledges, never a rail.
 * Pairs `gauge` tiles apart in pieces (both tracks lift off together, ends ≤ `ends` apart), each piece moved sideways
 * by ≤ `sway` and running ≤ `skew` aslant; the way's bends are cut by `cut` tiles (a sledge drives tight). A second,
 * fainter pair (K.second) runs on sections of the way, shifted to one side, so tracks cross flat. AN2: both fade out
 * linearly within `fade` tiles of a gate and of a bridge or ice ford under the way. All from tileHash (terrain cache).
 * Returns [{ pts: [[x, y]], fade: [0..1 per point], alpha, width }] in tiles, the faint pair first.
 */
export function sledTracks(map, K) {
  const gates = gatesOf(map);
  const S2 = K.second;
  const step = 0.1;
  const lerp = (r, h) => r[0] + (r[1] - r[0]) * h;
  const out = [];
  map.lines.forEach((raw, li) => {
    const pts = cutCorners(raw, K.cut);
    const at = [0];
    for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const len = at[at.length - 1];
    const nrm = (i) => { const l = at[i + 1] - at[i] || 1; return [(pts[i][1] - pts[i + 1][1]) / l, (pts[i + 1][0] - pts[i][0]) / l]; };
    // Position and offset direction at s (mitred at a bend, so a track keeps its distance around it).
    const place = (s) => {
      let i = 0;
      while (i < pts.length - 2 && at[i + 1] < s) i++;
      const t = (s - at[i]) / (at[i + 1] - at[i] || 1);
      let n = nrm(i);
      if (Math.abs(s - at[i + 1]) < 1e-9 && i < pts.length - 2) {
        const n2 = nrm(i + 1);
        const m = [n[0] + n2[0], n[1] + n2[1]];
        const k = 1 / (m[0] * n[0] + m[1] * n[1] || 1);
        n = [m[0] * k, m[1] * k];
      }
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t, n];
    };
    // AN2: along-the-way distance to the nearest water or bridge under the middle of the way.
    const wet = [];
    for (let s = 0; s <= len; s += step) {
      const [x, y] = place(s);
      const tr = map.terrainAt(Math.floor(x), Math.floor(y));
      if (tr === TERRAIN.water || tr === TERRAIN.bridge) wet.push(s);
    }
    const fadeAt = (s, x, y) => {
      let d = Infinity;
      for (const w of wet) d = Math.min(d, Math.abs(w - s));
      for (const gt of gates) d = Math.min(d, Math.hypot(gt.x - x, gt.y - y));
      return Math.max(0, Math.min(1, d / K.fade));
    };
    const track = (a, b, off, alpha, width) => {
      if (b - a < step) return;
      const ss = [a];
      for (let s = Math.ceil(a / step) * step; s < b; s += step) if (s > a + 1e-6) ss.push(s);
      for (let i = 1; i < at.length - 1; i++) if (at[i] > a && at[i] < b) ss.push(at[i]);
      ss.push(b);
      ss.sort((p, q) => p - q);
      const p = { pts: [], fade: [], alpha, width };
      for (const s of ss) {
        const [x, y, n] = place(s);
        const o = off((s - a) / (b - a));
        p.pts.push([x + n[0] * o, y + n[1] * o]);
        p.fade.push(fadeAt(s, x, y));
      }
      out.push(p);
    };
    // One pair along the way: pieces of P.piece tiles with gaps of P.gap; base(k) = sideways shift of piece k.
    const pair = (P, seed, alpha, width, base, on = () => true) => {
      for (let s = 0, k = 0; s < len; k++) {
        const h = (j) => tileHash(li, k, seed + j);
        const L = lerp(P.piece, h(0));
        if (on(s)) {
          const o = base(h);
          const sk = (h(2) * 2 - 1) * K.skew;
          for (const side of [-1, 1]) {
            const a = s + h(side < 0 ? 3 : 4) * K.ends;
            const b = Math.min(len, s + L) - h(side < 0 ? 5 : 6) * K.ends;
            track(a, b, (t) => o + sk * t + (side * K.gauge) / 2, alpha, width);
          }
        }
        s += L + lerp(P.gap, h(1));
      }
    };
    // AN1.4: the second pair on sections of S2.on tiles, every other one (which first: per line), shifted to one side.
    const sections = [];
    for (let s = 0, k = 0; s < len; k++) { const e = s + lerp(S2.on, tileHash(li, k, 201)); sections.push([s, e]); s = e; }
    const first = tileHash(li, 0, 202) < 0.5 ? 0 : 1;
    const side = tileHash(li, 0, 203) < 0.5 ? -1 : 1;
    pair(S2, 211, S2.alpha, S2.width, (h) => side * lerp(S2.shift, h(7)),
      (s) => sections.findIndex(([p, q]) => s >= p && s < q) % 2 === first);
    pair(K, 181, K.alpha, K.width, (h) => (h(7) * 2 - 1) * K.sway);
  });
  return out;
}

/** A polyline whose bends are cut so the cut passes `cut` tiles inside each corner (never more than half a leg). */
function cutCorners(pts, cut) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [p, q, r] = [pts[i - 1], pts[i], pts[i + 1]];
    const l1 = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const l2 = Math.hypot(r[0] - q[0], r[1] - q[1]);
    const u1 = [(q[0] - p[0]) / (l1 || 1), (q[1] - p[1]) / (l1 || 1)];
    const u2 = [(r[0] - q[0]) / (l2 || 1), (r[1] - q[1]) / (l2 || 1)];
    const half = Math.hypot(u2[0] - u1[0], u2[1] - u1[1]) / 2; // sin of half the turn
    if (half < 0.05) { out.push(q); continue; }
    const a = Math.min(cut / half, l1 / 2, l2 / 2);
    out.push([q[0] - u1[0] * a, q[1] - u1[1] * a], [q[0] + u2[0] * a, q[1] + u2[1] * a]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** Draws sledTracks into the terrain cache: opaque colours mixed into the path, round ends, faded pieces in steps. */
export function drawSledTracks(g, map, T, path, K) {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const seg = (pts, a, b) => {
    g.beginPath();
    g.moveTo(pts[a][0] * T, pts[a][1] * T);
    for (let i = a + 1; i <= b; i++) g.lineTo(pts[i][0] * T, pts[i][1] * T);
    g.stroke();
  };
  for (const p of sledTracks(map, K)) {
    g.lineWidth = p.width;
    if (p.fade.every((f) => f >= 1)) {
      g.strokeStyle = mixHex(path, K.color, p.alpha);
      seg(p.pts, 0, p.pts.length - 1);
      continue;
    }
    for (let i = 1; i < p.pts.length; i++) {
      const f = (p.fade[i - 1] + p.fade[i]) / 2;
      if (f < 0.02) continue;
      g.strokeStyle = mixHex(path, K.color, p.alpha * f);
      seg(p.pts, i - 1, i);
    }
  }
  g.lineCap = 'butt';
}

/** Ice (ART B3.2): snow drifts on the ice, a still gloss stripe, cracks with a light edge, a snow band at the shore. */
export function drawWinterStatic(g, map, T, ground, open = false, colours = null, cracks = 0, land = null) {
  drawFences(g, map, T);
  const mark = landmarkOf(map);
  if (land && mark?.kind === 'loco') land.landmark('loco', mark); else drawLoco(g, map, T);
  if (map.slopes?.length) drawGlacier(g, map, T, ground); // map 13 „Gletscher“: the slope is a glacier
  const I = W.ice;
  const ice = [];
  for (let r = 0; r < map.rows; r++) for (let c = 0; c < map.cols; c++) if (isIce(map, c, r)) ice.push(c, r);
  if (!ice.length) return;
  if (!open) drawIce(g, map, ice, T, I, cracks);
  // ART B6.1/B6.3: soft shore with a snow band; tips cut in the colour of the ice (pale on map 12, open after the thaw).
  // B6.2 after the thaw: a river with a dark middle (open water at the banks), the floes on top.
  const iceFill = biomeOf(map.look ?? map.biome).terrain.water[0];
  const iceColour = open ? W.open.water : map.thaw != null ? mixHex(iceFill, I.pale.fill, I.pale.alpha) : iceFill;
  drawShores(g, map, T, { ground, landColour: colours?.landColour ?? (() => ground), waterColour: () => iceColour,
    ...(land ? { band: land.look.ink, bandW: 0.07 } : {}),
    arc: land ? { color: land.look.ink, alpha: 0.4, w: 1, gap: 0.1 } : (!open && W.iceArc) || THEME.shoreArt.snowArc,
    rim: open ? W.open.water : null });
  if (open) drawFloes(g, ice, T); // map 12 „Eisgang“: the ice broke – open water with floes
}

/**
 * ART B6.4: flow of a glacier rect [a, b, w, h] – { along: 'x' | 'y', dir: ±1 }. It flows along its long side, away
 * from the map edge it starts at (map 13: from the north edge down into the valley).
 */
export function glacierFlow(map, [a, b, w, h]) {
  if (h >= w) return { along: 'y', dir: b === 0 || b + h < map.rows ? 1 : -1 };
  return { along: 'x', dir: a === 0 || a + w < map.cols ? 1 : -1 };
}

/**
 * Ogives (flow arcs) of a glacier rect: every `ogive.step` tiles one flat arc over the whole width, its middle
 * `ogive.sag` tiles downstream. Returns [{ x0, y0, cx, cy, x1, y1 }] (quadratic curve, control point doubled sag).
 */
export function ogivesOf(map, rect) {
  const [a, b, w, h] = rect;
  const O = W.glacier.ogive;
  const { along, dir } = glacierFlow(map, rect);
  const len = along === 'y' ? h : w;
  const out = [];
  for (let s = O.step / 2; s < len; s += O.step) {
    const k = dir > 0 ? s : len - s;
    if (along === 'y') out.push({ x0: a, y0: b + k, cx: a + w / 2, cy: b + k + 2 * O.sag * dir, x1: a + w, y1: b + k });
    else out.push({ x0: a + k, y0: b, cx: a + k + 2 * O.sag * dir, cy: b + h / 2, x1: a + k, y1: b + h });
  }
  return out;
}

/**
 * Lateral moraine: `moraine.n` rubble stones per tile along both long sides, inside a band `moraine.w` wide.
 * Returns [{ x, y, d }] in tiles. Stable per map (tileNoise).
 */
export function moraineOf(map, rect) {
  const [a, b, w, h] = rect;
  const M = W.glacier.moraine;
  const { along } = glacierFlow(map, rect);
  const len = along === 'y' ? h : w;
  const out = [];
  for (let i = 0; i < len; i++) {
    for (const side of [0, 1]) {
      for (let k = 0; k < M.n; k++) {
        const t = i + (k + tileNoise(i, side, 90 + k)) / M.n;
        const deep = tileNoise(i, side, 100 + k) * M.w;
        const d = M.dia[0] + tileNoise(i, side, 110 + k) * (M.dia[1] - M.dia[0]);
        const across = side ? (along === 'y' ? w : h) - deep : deep;
        out.push(along === 'y' ? { x: a + across, y: b + t, d } : { x: a + t, y: b + across, d });
      }
    }
  }
  return out;
}

/**
 * Marginal crevasses: only in the 2 tiles at each long side, at most one per 2 × 2 block, on about `share` of the
 * blocks – a short zigzag from the edge into the ice, slanting upstream. Returns [[x, y], …] lists in tiles.
 */
export function marginCrevasses(map, rect) {
  const [a, b, w, h] = rect;
  const G = W.glacier;
  const { along, dir } = glacierFlow(map, rect);
  const len = along === 'y' ? h : w;
  const width = along === 'y' ? w : h;
  const out = [];
  for (let s = 0; s + 2 <= len; s += 2) {
    for (const side of [0, 1]) {
      if (tileNoise(s, side, 81) >= G.share) continue;
      const at = s + 0.5 + tileNoise(s, side, 82);
      const l = G.len[0] + tileNoise(s, side, 84) * (G.len[1] - G.len[0]);
      const start = side ? width - G.moraine.w : G.moraine.w;
      const inward = side ? -1 : 1;
      const pts = [];
      for (let k = 0; k <= 3; k++) {
        const q = (l * k) / 3;
        const across = start + inward * q * 0.7;
        const flow = at - dir * q * 0.7 + (k % 2 ? 0.06 : -0.06);
        pts.push(along === 'y' ? [a + across, b + flow] : [a + flow, b + across]);
      }
      out.push(pts);
    }
  }
  return out;
}

/**
 * ART B6.4 „Der Gletscher“ (map 13): an opaque blue-grey ice tongue with flow arcs, marginal crevasses and a lateral
 * moraine on both long sides; a ragged snow band only where the tongue ends on flat ground. Replaces the slope
 * hatching (render.js skips drawSlopes on winter maps). Path tiles stay free. The net light reaches it only weakly
 * (netlight.js, `glacier.light`).
 */
function drawGlacier(g, map, T, ground) {
  const G = W.glacier;
  const on = (c, r) => map.slopes.some(([a, b, w, h]) => c >= a && c < a + w && r >= b && r < b + h);
  const free = (c, r) => on(c, r) && map.terrainAt(c, r) !== TERRAIN.path;
  g.save();
  g.beginPath();
  for (const [a, b, w, h] of map.slopes) {
    for (let r = b; r < b + h; r++) for (let c = a; c < a + w; c++) if (free(c, r)) g.rect(c * T, r * T, T, T);
  }
  g.clip();
  g.fillStyle = G.fill;
  g.fill();
  const O = G.ogive;
  for (const [color, alpha, width, off] of [[O.shade, O.shadeA, O.shadeW, O.off], [O.color, O.alpha, O.w, 0]]) {
    g.strokeStyle = color;
    g.globalAlpha = alpha;
    g.lineWidth = width;
    g.beginPath();
    for (const rect of map.slopes) {
      for (const o of ogivesOf(map, rect)) {
        g.moveTo(o.x0 * T, o.y0 * T + off);
        g.quadraticCurveTo(o.cx * T, o.cy * T + off, o.x1 * T, o.y1 * T + off);
      }
    }
    g.stroke();
  }
  g.globalAlpha = 1;
  g.lineWidth = 1;
  g.lineJoin = 'miter';
  for (const [color, off] of [[G.crackLight, 1], [G.crack, 0]]) {
    g.strokeStyle = color;
    g.beginPath();
    for (const rect of map.slopes) {
      for (const pts of marginCrevasses(map, rect)) {
        g.moveTo(pts[0][0] * T + off, pts[0][1] * T + off);
        for (let k = 1; k < pts.length; k++) g.lineTo(pts[k][0] * T + off, pts[k][1] * T + off);
      }
    }
    g.stroke();
  }
  // Lateral moraine: rubble like ore scree (B5.3), edge light top left.
  const M = G.moraine;
  const stones = map.slopes.flatMap((rect) => moraineOf(map, rect));
  g.fillStyle = M.stone;
  g.beginPath();
  for (const p of stones) { const r = (p.d / 2) * T; g.moveTo(p.x * T + r, p.y * T); g.arc(p.x * T, p.y * T, r, 0, TAU); }
  g.fill();
  g.strokeStyle = M.rim;
  g.beginPath();
  for (const p of stones) {
    const r = (p.d / 2) * T * 0.85;
    g.moveTo(p.x * T + Math.cos(Math.PI * 1.05) * r, p.y * T + Math.sin(Math.PI * 1.05) * r);
    g.arc(p.x * T, p.y * T, r, Math.PI * 1.05, Math.PI * 1.6);
  }
  g.stroke();
  g.restore();
  // Snow band where the tongue ends on flat ground (the long sides carry the moraine).
  const color = mixHex(ground, W.band.color, G.edgeA);
  const flat = (c, r) => { const t = map.terrainAt(c, r); return t !== -1 && t !== TERRAIN.path && !on(c, r); };
  g.save();
  g.beginPath();
  for (let r = 0; r < map.rows; r++) for (let c = 0; c < map.cols; c++) if (!on(c, r)) g.rect(c * T, r * T, T, T);
  g.clip();
  for (const rect of map.slopes) {
    const [a, b, w, h] = rect;
    const { along } = glacierFlow(map, rect);
    for (let r = b; r < b + h; r++) {
      for (let c = a; c < a + w; c++) {
        for (const [dx, dy] of along === 'y' ? [[0, -1], [0, 1]] : [[-1, 0], [1, 0]]) {
          if (!flat(c + dx, r + dy)) continue;
          const x0 = dx === 1 ? c + 1 : c;
          const y0 = dy === 1 ? r + 1 : r;
          const pts = dx ? [[x0, r], [x0, r + 1]] : [[c, y0], [c + 1, y0]];
          raggedBand(g, pts, T, G.edge, color, c * 0.53 + r * 0.29);
        }
      }
    }
  }
  g.restore();
}

/** Map 12 after the thaw: a few floes (5-corner polygons, 0.2–0.35 tiles) on about `open.floes` of the water tiles. */
function drawFloes(g, ice, T) {
  const O = W.open;
  g.fillStyle = O.floe;
  g.globalAlpha = O.floeA;
  g.beginPath();
  for (let i = 0; i < ice.length; i += 2) {
    const c = ice[i];
    const r = ice[i + 1];
    if (tileNoise(c, r, 61) >= O.floes) continue;
    const cx = (c + 0.3 + tileNoise(c, r, 62) * 0.4) * T;
    const cy = (r + 0.3 + tileNoise(c, r, 63) * 0.4) * T;
    const rad = (0.2 + tileNoise(c, r, 64) * 0.15) * T;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU + tileNoise(c, r, 65 + k) * 0.8;
      const rr = rad * (0.7 + tileNoise(c, r, 70 + k) * 0.3);
      const x = cx + Math.cos(a) * rr;
      const y = cy + Math.sin(a) * rr * 0.7;
      if (k) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.closePath();
  }
  g.fill();
  g.globalAlpha = 1;
}

function drawIce(g, map, ice, T, I, cracks = 0) {
  g.save();
  g.beginPath();
  for (let i = 0; i < ice.length; i += 2) g.rect(ice[i] * T, ice[i + 1] * T, T, T);
  g.clip();
  // QA-Spaß 2026-12-05 (map 12 „Eisgang“): ice that will break reads as ice – pale white-blue, so the change to dark
  // open water after the thaw catches the eye at once. Other winter maps keep the dark ice.
  const pale = map.thaw != null;
  if (pale) {
    g.globalAlpha = I.pale.alpha;
    g.fillStyle = I.pale.fill;
    g.fill();
    g.globalAlpha = 1;
  }
  // snow on the ice: soft ellipses, about snowShare of the area
  g.fillStyle = I.snow;
  for (let i = 0; i < ice.length; i += 2) {
    const c = ice[i];
    const r = ice[i + 1];
    if (tileNoise(c, r, 51) >= I.snowShare * 2.5) continue;
    g.beginPath();
    g.ellipse((c + tileNoise(c, r, 52)) * T, (r + tileNoise(c, r, 53)) * T, T * 0.5, T * 0.18, -0.35, 0, TAU);
    g.fill();
  }
  // gloss: one diagonal stripe per 6 × 6 block
  g.strokeStyle = I.gloss;
  g.lineWidth = I.glossW * T;
  g.beginPath();
  for (let r0 = 0; r0 < map.rows; r0 += 6) {
    for (let c0 = 0; c0 < map.cols; c0 += 6) {
      const x = (c0 + 1 + tileNoise(c0, r0, 54) * 4) * T;
      const y = (r0 + 1 + tileNoise(c0, r0, 55) * 4) * T;
      g.moveTo(x - T * 1.2, y + T * 1.2); g.lineTo(x + T * 1.2, y - T * 1.2);
    }
  }
  g.stroke();
  // cracks: one per 3 × 3 block, a light edge 1 px beside the dark line
  g.lineWidth = 1;
  g.lineJoin = 'miter';
  for (const [color, off] of [[I.crackLight, 1], [pale ? I.pale.crack : I.crack, 0]]) {
    g.strokeStyle = color;
    g.beginPath();
    for (let r0 = 0; r0 < map.rows; r0 += 3) {
      for (let c0 = 0; c0 < map.cols; c0 += 3) {
        const pts = crackOf(map, c0, r0);
        if (!pts) continue;
        g.moveTo(pts[0][0] * T + off, pts[0][1] * T + off);
        for (let k = 1; k < pts.length; k++) g.lineTo(pts[k][0] * T + off, pts[k][1] * T + off);
      }
    }
    g.stroke();
  }
  if (cracks > 0) drawThawCracks(g, map, T, I.stages[cracks - 1]);
  g.restore();
}

/**
 * QA-Spaß 08.12. (map 12 „Eisgang“): the ice breaks in steps before the thaw – stage 1 fine long cracks, stage 2 broad
 * cracks in the colour of the open water with a light edge. The player sees on the map that the ice will go.
 */
function drawThawCracks(g, map, T, S) {
  const paths = [];
  for (let r0 = 0; r0 < map.rows; r0 += 3) {
    for (let c0 = 0; c0 < map.cols; c0 += 3) {
      for (let k = 0; k <= S.extra; k++) {
        const pts = crackOf(map, c0, r0, k * 10);
        if (pts) paths.push(pts);
      }
    }
  }
  g.lineJoin = 'round';
  g.lineCap = 'round';
  for (const [color, width, off] of [[I_EDGE(), S.width * T + S.edge * 2, -S.edge], [W.open.water, S.width * T, 0]]) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.beginPath();
    for (const pts of paths) {
      g.moveTo(pts[0][0] * T + off, pts[0][1] * T + off);
      for (let k = 1; k < pts.length; k++) g.lineTo(pts[k][0] * T + off, pts[k][1] * T + off);
    }
    g.stroke();
  }
  g.lineCap = 'butt';
  g.lineJoin = 'miter';
}

/**
 * Snow fences (ART B3.4): at most one row per 4 × 4 block, on a ground tile two tiles from the path (one free tile
 * between). Returns [{ col, row }] – the centre of the 5 posts. Stable per map.
 */
const fenceCache = new WeakMap();
export function fenceSpots(map) {
  let list = fenceCache.get(map);
  if (list) return list;
  list = [];
  const ground = (c, r) => map.terrainAt(c, r) === TERRAIN.ground;
  const near = (c, r, d) => {
    for (let y = r - d; y <= r + d; y++) for (let x = c - d; x <= c + d; x++) if (map.terrainAt(x, y) === TERRAIN.path) return true;
    return false;
  };
  const mark = landmarkOf(map);
  for (let r0 = 0; r0 < map.rows; r0 += 4) {
    for (let c0 = 0; c0 < map.cols; c0 += 4) {
      if (tileNoise(c0, r0, 61) >= W.fence.share) continue;
      let hit = null;
      for (let k = 0; k < 16 && !hit; k++) {
        const c = c0 + ((k + Math.floor(tileNoise(c0, r0, 62) * 16)) % 4);
        const r = r0 + Math.floor(((k + Math.floor(tileNoise(c0, r0, 62) * 16)) % 16) / 4);
        if (!ground(c, r) || !ground(c, r - 1) || !ground(c, r + 1)) continue;
        if (near(c, r, 1) || !near(c, r, 2)) continue;
        if (mark && c >= mark.col - 1 && r >= mark.row - 1 && c <= mark.col + mark.w && r <= mark.row + mark.h) continue;
        hit = { col: c, row: r };
      }
      if (hit) list.push(hit);
    }
  }
  fenceCache.set(map, list);
  return list;
}

/** A row of 5 short posts across the wind (from west-north-west) with a snow drift on its lee side. */
function drawFences(g, map, T) {
  const F = W.fence;
  if (!F.share) return;
  const wind = 0.38; // lee direction (≈ ESE), as the drifts in render.js
  const ax = -Math.sin(wind);
  const ay = Math.cos(wind); // along the fence: across the wind
  for (const { col, row } of fenceSpots(map)) {
    const cx = (col + 0.5) * T;
    const cy = (row + 0.5) * T;
    // drift behind the fence (lee side)
    g.strokeStyle = biomeOf(map.look ?? map.biome).feature.color;
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(cx + Math.cos(wind) * T * 0.2, cy + Math.sin(wind) * T * 0.2, T * 0.75, T * 0.18, wind + Math.PI / 2, Math.PI * 1.1, Math.PI * 1.9);
    g.stroke();
    g.strokeStyle = F.color;
    g.lineWidth = F.width;
    g.lineCap = 'round';
    g.beginPath();
    for (let i = 0; i < 5; i++) {
      const u = (i - 2) * F.gap * T;
      const px = cx + ax * u;
      const py = cy + ay * u;
      g.moveTo(px, py - F.post * T * 0.5); g.lineTo(px, py + F.post * T * 0.5);
    }
    g.moveTo(cx - ax * 2 * F.gap * T, cy - ay * 2 * F.gap * T); g.lineTo(cx + ax * 2 * F.gap * T, cy + ay * 2 * F.gap * T);
    g.stroke();
    g.lineCap = 'butt';
  }
}

/**
 * The snowed-in train (ART B3.4, landmark of the winter): engine 1.6 × 0.6 tiles with boiler and chimney, two wagons
 * behind it, the top half of all under snow, turned 15° on a short piece of track. No light, no smoke.
 */
function drawLoco(g, map, T) {
  const m = landmarkOf(map);
  if (m?.kind !== 'loco') return;
  const L = W.loco;
  g.save();
  g.translate((m.col + m.w / 2) * T, (m.row + m.h / 2) * T);
  g.rotate((L.tilt * Math.PI) / 180);
  // track: two rails and a few sleepers
  g.strokeStyle = L.rail;
  g.lineWidth = 2;
  g.beginPath();
  for (let i = -8; i <= 8; i++) { g.moveTo(i * 0.22 * T, -0.34 * T); g.lineTo(i * 0.22 * T, 0.34 * T); }
  g.stroke();
  g.lineWidth = 1.5;
  g.beginPath();
  for (const y of [-0.22, 0.22]) { g.moveTo(-1.85 * T, y * T); g.lineTo(1.85 * T, y * T); }
  g.stroke();
  // shadow, then engine (bow to the east) and two wagons
  const parts = [[-0.2, 1.6, 0.6], [-0.85, 0.6, 0.5], [-1.5, 0.6, 0.5]]; // [left end, length, width] in tiles
  g.fillStyle = biomeOf(map.look ?? map.biome).shadow;
  for (const [x0, len, w] of parts) g.fillRect((x0 + 0.08) * T, (-w / 2 + 0.08) * T, len * T, w * T);
  for (const [x0, len, w] of parts) {
    const x = x0 * T;
    const y = (-w / 2) * T;
    g.fillStyle = L.body;
    g.beginPath(); g.roundRect(x, y, len * T, w * T, T * 0.06); g.fill();
    g.strokeStyle = THEME.outline; g.lineWidth = 1; g.stroke();
    g.globalAlpha = L.snowA;
    g.fillStyle = W.snow;
    g.beginPath(); g.roundRect(x + T * 0.03, y + T * 0.03, len * T - T * 0.06, (w / 2) * T - T * 0.03, T * 0.05); g.fill();
    g.globalAlpha = 1;
  }
  // boiler front and chimney
  g.fillStyle = L.body;
  g.beginPath(); g.arc(T * 1.25, 0, T * 0.225, 0, Math.PI * 2); g.fill();
  g.strokeStyle = THEME.outline; g.stroke();
  g.globalAlpha = L.snowA;
  g.fillStyle = W.snow;
  g.beginPath(); g.arc(T * 1.25, 0, T * 0.2, Math.PI, Math.PI * 2); g.fill();
  g.globalAlpha = 1;
  g.fillStyle = THEME.steelDark;
  g.beginPath(); g.arc(T * 1.0, 0, T * 0.07, 0, Math.PI * 2); g.fill();
  g.restore();
}

/** Ice holes and cold flames at the gas wells (ART B3.2). World units, camera set; `now` in seconds. */
export function drawWinterLive(ctx, state, map, T, now, sizeOf) {
  if (map.biome !== 'winter') return;
  const H = W.hole;
  for (const b of state.buildings) {
    if (b.type !== 'gaswell') continue;
    const at = iceHoleOf(map, b, sizeOf(b));
    if (!at) continue;
    const x = (at.col + 0.5) * T;
    const y = (at.row + 0.5) * T;
    ctx.fillStyle = H.fill;
    ctx.beginPath(); ctx.arc(x, y, H.r * T, 0, TAU); ctx.fill();
    ctx.strokeStyle = H.rim; ctx.lineWidth = H.rimW; ctx.stroke();
    if (!b.working) continue; // a still hole: the well stands
    const f = 0.75 + 0.25 * Math.sin(now * TAU * H.flicker + b.id);
    ctx.globalAlpha = H.flameA * f;
    ctx.fillStyle = H.flame;
    ctx.beginPath(); ctx.arc(x, y, H.flameR * T * (0.8 + 0.4 * f), 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  }
}
