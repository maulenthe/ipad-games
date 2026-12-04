// Biome features (ART.md "Art Bible 2.0" B2): three features at the edge of the field that tell the biome in 1 s.
// Coast: beach with surf (or a quay wall with bollards in a harbour basin, `map.quays`), quiet waves, a lighthouse.
// Mountain: rock ridge where a slope meets flat land, avalanche fences on slopes, a snow-capped peak.
// Static parts go into the cached terrain layer (drawBiomeStatic); only surf, waves and the lamp are live
// (drawBiomeLive, after the net light, so the lamp shines in the dusk). Pure parts (shoreEdges, waveSpots,
// activeWaves) are tested without a DOM.
import { CONFIG } from './config.js';
import { THEME, tint } from './theme.js';
import { TERRAIN } from './sim/map.js';
import { landmarkOf } from './sim/landmark.js';

const TAU = Math.PI * 2;
const A = CONFIG.anim.biome;
const edgeCache = new WeakMap();
const depthCache = new WeakMap();
const waveCache = new WeakMap();

function hash(col, row, k) {
  let x = (Math.imul(col + 59, 374761393) + Math.imul(row + 83, 668265263) + Math.imul(k + 11, 362437)) | 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

const inRect = (col, row, [c, r, w, h]) => col >= c && row >= r && col < c + w && row < r + h;

/**
 * Every side of a water tile that touches land (not path, pier or bridge): { col, row, x0, y0, x1, y1, nx, ny } in
 * tile units, (nx, ny) points into the water. Edges of water inside a `map.quays` rect are quay walls.
 */
export function shoreEdges(map) {
  let e = edgeCache.get(map);
  if (e) return e;
  e = { beach: [], quay: [] };
  const land = (c, r) => {
    const t = map.terrainAt(c, r);
    return t !== -1 && t !== TERRAIN.water && t !== TERRAIN.path && t !== TERRAIN.bridge;
  };
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      if (map.terrainAt(c, r) !== TERRAIN.water) continue;
      const quay = (map.quays ?? []).some((q) => inRect(c, r, q));
      for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
        if (!land(c + dx, r + dy)) continue;
        const x0 = dx === 1 ? c + 1 : c;
        const y0 = dy === 1 ? r + 1 : r;
        (quay ? e.quay : e.beach).push({ col: c, row: r, x0, y0, x1: dx === 0 ? x0 + 1 : x0, y1: dy === 0 ? y0 + 1 : y0, nx: -dx, ny: -dy });
      }
    }
  }
  edgeCache.set(map, e);
  return e;
}

/**
 * QA-Spaß 04.12. (coast readable in the overview): depth of every water tile in steps from the land, 1 = touches land
 * (also diagonally), capped at THEME.coastArt.depth.length; 0 for every other tile. Off-map counts as open sea; path,
 * pier and bridge tiles do not count as land. Cached per map. Index = row * cols + col.
 */
export function waterDepth(map) {
  let d = depthCache.get(map);
  if (d) return d;
  const { cols, rows } = map;
  const max = THEME.coastArt.depth.length;
  d = new Uint8Array(cols * rows);
  const isLand = (c, r) => {
    if (c < 0 || r < 0 || c >= cols || r >= rows) return false;
    const t = map.terrainAt(c, r);
    return t !== -1 && t !== TERRAIN.water && t !== TERRAIN.path && t !== TERRAIN.bridge;
  };
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (map.terrainAt(c, r) !== TERRAIN.water) continue;
      let best = max;
      for (let dr = -max + 1; dr < max; dr++) {
        for (let dc = -max + 1; dc < max; dc++) {
          const k = Math.max(Math.abs(dr), Math.abs(dc));
          if (k < best && isLand(c + dc, r + dr)) best = k;
        }
      }
      d[r * cols + c] = Math.max(1, best);
    }
  }
  depthCache.set(map, d);
  return d;
}

/** Same stable 0..1 noise per tile as the biome features (render.js thins the wave marks on deep water). */
export function tileNoise(col, row, k = 0) {
  return hash(col, row, k);
}

/** One wave spot per 4 × 4 block of open water: { x, y, at } (centre in tiles, start offset in s), staggered. */
export function waveSpots(map) {
  let w = waveCache.get(map);
  if (w) return w;
  const wet = (c, r) => { const t = map.terrainAt(c, r); return t === -1 || t === TERRAIN.water; };
  const list = [];
  for (let r0 = 0; r0 < map.rows; r0 += 4) {
    for (let c0 = 0; c0 < map.cols; c0 += 4) {
      const c = c0 + Math.floor(hash(c0, r0, 1) * 4);
      const r = r0 + Math.floor(hash(c0, r0, 2) * 4);
      if (map.terrainAt(c, r) !== TERRAIN.water || !wet(c - 1, r) || !wet(c + 1, r) || !wet(c, r - 1) || !wet(c, r + 1)) continue;
      list.push({ x: c + 0.5, y: r + 0.5, key: hash(c, r, 3) });
    }
  }
  // Even start offsets in a random order: at any time at most waveMax waves show.
  list.sort((a, b) => a.key - b.key);
  const cycle = A.waveLife * Math.max(1, list.length / A.waveMax);
  w = { cycle, list: list.map((s, i) => ({ x: s.x, y: s.y, at: (i * cycle) / Math.max(1, list.length) })) };
  waveCache.set(map, w);
  return w;
}

/** Waves showing at time `now`: [{ x, y, p }] with p in [0, 1) through the wave's life. */
export function activeWaves(spots, now, out = []) {
  out.length = 0;
  for (const s of spots.list) {
    const t = (((now - s.at) % spots.cycle) + spots.cycle) % spots.cycle;
    if (t < A.waveLife) out.push({ x: s.x, y: s.y, p: t / A.waveLife });
  }
  return out;
}

// --- static (terrain layer) ----------------------------------------------------------------------------------

function bandRect(g, e, depth, T) {
  // A strip of `depth` tiles on the water side of the edge.
  const x = Math.min(e.x0, e.x0 + e.nx * depth);
  const y = Math.min(e.y0, e.y0 + e.ny * depth);
  const w = e.nx ? depth : 1;
  const h = e.ny ? depth : 1;
  g.fillRect(x * T, y * T, w * T, h * T);
}

function drawCoastStatic(g, map, T) {
  const C = THEME.coastArt;
  const { beach, quay } = shoreEdges(map);
  g.fillStyle = C.gravel;
  for (const e of beach) bandRect(g, e, C.gravelW, T);
  // Pebbles on the beach (QA-Spaß 04.12.: the strip reads in the overview, not only as a line).
  g.fillStyle = C.pebble;
  for (const e of beach) {
    for (let k = 0; k < C.pebbles; k++) {
      const along = hash(e.col * 4 + k, e.row * 4 + (e.nx + 2) * 7 + e.ny, 5);
      const deep = 0.15 + 0.7 * hash(e.col, e.row * 9 + k, 6);
      const x = e.x0 + (e.x1 - e.x0) * along + e.nx * C.gravelW * deep;
      const y = e.y0 + (e.y1 - e.y0) * along + e.ny * C.gravelW * deep;
      g.beginPath(); g.arc(x * T, y * T, C.pebbleR * T * (0.7 + 0.6 * hash(e.col, e.row, 7 + k)), 0, TAU); g.fill();
    }
  }
  g.fillStyle = C.quay;
  for (const e of quay) bandRect(g, e, C.quayW, T);
  // Joints across the quay stone every jointStep tiles, bollards every bollardStep tiles.
  g.strokeStyle = C.joint;
  g.lineWidth = 1;
  g.beginPath();
  for (const e of quay) {
    for (let k = C.jointStep; k < 1; k += C.jointStep) {
      const x = e.x0 + (e.x1 - e.x0) * k;
      const y = e.y0 + (e.y1 - e.y0) * k;
      g.moveTo(x * T, y * T);
      g.lineTo((x + e.nx * C.quayW) * T, (y + e.ny * C.quayW) * T);
    }
  }
  g.stroke();
  for (const e of quay) {
    if ((e.nx ? e.row : e.col) % C.bollardStep) continue;
    const x = (e.x0 + e.x1) / 2 + e.nx * C.quayW * 0.5;
    const y = (e.y0 + e.y1) / 2 + e.ny * C.quayW * 0.5;
    g.fillStyle = C.bollard;
    g.beginPath(); g.arc(x * T, y * T, C.bollardR * T, 0, TAU); g.fill();
    g.fillStyle = THEME.brass;
    g.beginPath(); g.arc(x * T, y * T, C.bollardR * T * 0.5, 0, TAU); g.fill();
  }
  const mark = landmarkOf(map);
  if (mark?.kind === 'lighthouse') {
    const L = C.tower;
    const cx = (mark.col + 0.5) * T;
    const cy = (mark.row + 0.5) * T;
    g.fillStyle = L.rim;
    g.beginPath(); g.arc(cx + T * 0.05, cy + T * 0.07, L.r * T, 0, TAU); g.fill(); // shadow, light from top left
    for (let i = 0; i < 4; i++) {
      g.fillStyle = i % 2 ? L.white : L.red;
      g.beginPath();
      g.arc(cx, cy, L.r * T, (i * TAU) / 4, ((i + 1) * TAU) / 4);
      g.arc(cx, cy, L.r * T * 0.62, ((i + 1) * TAU) / 4, (i * TAU) / 4, true);
      g.closePath(); g.fill();
    }
    g.fillStyle = THEME.steelDark;
    g.beginPath(); g.arc(cx, cy, L.r * T * 0.62, 0, TAU); g.fill();
    g.strokeStyle = L.rim; g.lineWidth = 1;
    g.beginPath(); g.arc(cx, cy, L.r * T, 0, TAU); g.stroke();
  }
}

function drawMountainStatic(g, map, T) {
  const M = THEME.mountainArt;
  const flat = (c, r) => map.terrainAt(c, r) === TERRAIN.ground;
  // 1. Ridge: flat teeth on the slope side of every slope edge that meets flat ground.
  g.lineWidth = 1;
  for (const rect of map.slopes ?? []) {
    const [c0, r0, w, h] = rect;
    for (let r = r0; r < r0 + h; r++) {
      for (let c = c0; c < c0 + w; c++) {
        if (map.terrainAt(c, r) === TERRAIN.path) continue;
        for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
          if (inRect(c + dx, r + dy, rect) || !flat(c + dx, r + dy)) continue;
          const n = M.teeth[0] + Math.floor(hash(c, r, dx * 3 + dy + 7) * (M.teeth[1] - M.teeth[0] + 1));
          // Edge from (ax, ay) along (ux, uy); teeth stand inward (-dx, -dy).
          const ax = dx === 1 ? c + 1 : c;
          const ay = dy === 1 ? r + 1 : r;
          const ux = dx === 0 ? 1 : 0;
          const uy = dy === 0 ? 1 : 0;
          for (let i = 0; i < n; i++) {
            const s0 = i / n;
            const s1 = (i + 1) / n;
            const tip = (s0 + s1) / 2 + (hash(c + i, r, 9) - 0.5) * 0.3 / n;
            const hgt = M.ridgeH * (0.7 + hash(c, r + i, 10) * 0.6);
            const p = (s, d) => [(ax + ux * s - dx * d) * T, (ay + uy * s - dy * d) * T];
            const [x0, y0] = p(s0, 0);
            const [x1, y1] = p(tip, hgt);
            const [x2, y2] = p(s1, 0);
            g.fillStyle = M.ridge;
            g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineTo(x2, y2); g.closePath(); g.fill();
            // Light side: the flank that faces the top left.
            g.strokeStyle = M.ridgeLight;
            g.beginPath();
            if (x0 + y0 < x2 + y2) { g.moveTo(x0, y0); g.lineTo(x1, y1); } else { g.moveTo(x2, y2); g.lineTo(x1, y1); }
            g.stroke();
          }
        }
      }
    }
    // 2. Avalanche fences: at most one row per fenceBlock² tiles on free slope tiles, along the contour.
    g.strokeStyle = M.fence;
    g.lineWidth = M.fenceW;
    g.lineCap = 'round';
    g.beginPath();
    for (let br = r0; br < r0 + h; br += M.fenceBlock) {
      for (let bc = c0; bc < c0 + w; bc += M.fenceBlock) {
        if (hash(bc, br, 21) >= M.fenceShare) continue;
        const c = Math.min(c0 + w - 1, bc + Math.floor(hash(bc, br, 22) * M.fenceBlock));
        const r = Math.min(r0 + h - 1, br + Math.floor(hash(bc, br, 23) * M.fenceBlock));
        if (!flat(c, r)) continue;
        for (let i = 0; i < 4; i++) {
          const x = c + 0.14 + i * 0.19;
          const y = r + 0.42 - i * 0.03; // the slope hatching leans the same way
          g.moveTo(x * T, y * T);
          g.lineTo((x + 0.12) * T, (y - 0.02) * T);
        }
      }
    }
    g.stroke();
    g.lineCap = 'butt';
  }
  // 3. Peak: three rock faces (light from top left) and a snow cap on the top third.
  const mark = landmarkOf(map);
  if (mark?.kind !== 'peak') return;
  const s = mark.w * T;
  const P = (u, v) => [mark.col * T + u * s, mark.row * T + v * s];
  const poly = (pts, fill) => {
    g.fillStyle = fill;
    g.beginPath();
    pts.forEach(([u, v], i) => { const [x, y] = P(u, v); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    g.closePath(); g.fill();
  };
  const S = [0.55, 0.1];
  const L = [0.16, 0.56];
  const R = [0.86, 0.48];
  const BL = [0.04, 0.95];
  const BR = [0.97, 0.92];
  const M2 = [0.5, 0.97];
  const I = [0.52, 0.62];
  g.fillStyle = THEME.shadow;
  g.beginPath();
  { const [x, y] = P(0.5, 0.95); g.ellipse(x + s * 0.04, y, s * 0.48, s * 0.06, 0, 0, TAU); }
  g.fill();
  poly([BL, L, S, R, BR, M2], M.peak[1]);
  poly([BL, L, S, I, M2], M.peak[2]);
  poly([S, R, BR, [0.74, 0.66]], M.peak[0]);
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const Ls = lerp(S, L, 0.34);
  const Rs = lerp(S, R, 0.38);
  g.globalAlpha = M.snowA;
  poly([S, Rs, [0.66, 0.31], [0.6, 0.27], [0.53, 0.34], [0.46, 0.27], [0.4, 0.31], Ls], M.snow);
  g.globalAlpha = 1;
  g.strokeStyle = THEME.edgeLight.color;
  g.lineWidth = 1;
  g.beginPath();
  { const [x0, y0] = P(...L); const [x1, y1] = P(...S); g.moveTo(x0, y0); g.lineTo(x1, y1); }
  g.stroke();
}

/** Static biome features in the terrain layer (after fields and slopes, before grid and paths). */
export function drawBiomeStatic(g, map, T) {
  if (map.biome === 'coast') drawCoastStatic(g, map, T);
  else if (map.biome === 'mountain') drawMountainStatic(g, map, T);
}

// --- live (each frame) ---------------------------------------------------------------------------------------

const waveBuf = [];

/**
 * Surf, waves and the lighthouse lamp with its turning beam (coast only). World units, camera set.
 * ART B2: with „Wetter Aus“ (`weather` false) surf and waves stay away; the lighthouse stays (a building).
 */
export function drawBiomeLive(ctx, map, T, now, weather = true) {
  if (map.biome !== 'coast') return;
  const C = THEME.coastArt;
  if (weather) drawSurf(ctx, map, T, now, C);
  drawBeam(ctx, map, T, now, C);
}

function drawSurf(ctx, map, T, now, C) {
  const { beach } = shoreEdges(map);
  // Surf: two foam lines in front of the gravel, wandering onto the beach and back.
  const shift = A.surfShift * (0.5 + 0.5 * Math.sin((now * TAU) / A.surfPeriod));
  ctx.lineWidth = C.foamW * T;
  ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const off = C.gravelW + C.foamGap * (i + 0.5) - shift;
    ctx.strokeStyle = tint(C.foam, C.foamA[i]);
    ctx.beginPath();
    for (const e of beach) {
      ctx.moveTo((e.x0 + e.nx * off) * T, (e.y0 + e.ny * off) * T);
      ctx.lineTo((e.x1 + e.nx * off) * T, (e.y1 + e.ny * off) * T);
    }
    ctx.stroke();
  }
  // Waves: a short arc that rises and fades.
  ctx.lineWidth = Math.max(1, T * 0.03);
  for (const w of activeWaves(waveSpots(map), now, waveBuf)) {
    ctx.strokeStyle = tint(C.foam, C.waveA * Math.sin(Math.PI * w.p));
    ctx.beginPath();
    ctx.arc(w.x * T, (w.y + 0.12) * T, C.waveW * 0.5 * T, Math.PI * 1.2, Math.PI * 1.8);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
}

function drawBeam(ctx, map, T, now, C) {
  const mark = landmarkOf(map);
  if (mark?.kind !== 'lighthouse') return;
  const B = C.beam;
  const cx = (mark.col + 0.5) * T;
  const cy = (mark.row + 0.5) * T;
  const a = (now * TAU) / A.beamPeriod;
  const half = (B.angle * Math.PI) / 360;
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, B.length * T);
  grad.addColorStop(0, tint(B.color, B.alpha));
  grad.addColorStop(1, tint(B.color, 0));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, B.length * T, a - half, a + half);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = THEME.brass;
  ctx.beginPath(); ctx.arc(cx, cy, C.tower.lantern * T, 0, TAU); ctx.fill();
  ctx.fillStyle = tint(B.color, 0.85);
  ctx.beginPath(); ctx.arc(cx, cy, C.tower.lantern * T * 0.45, 0, TAU); ctx.fill();
}
