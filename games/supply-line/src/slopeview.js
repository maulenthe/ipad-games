import { THEME } from './theme.js';
import { CONFIG } from './config.js';
import { TERRAIN } from './sim/map.js';

/** Downhill direction of a map's slopes as a unit step in tiles (map.slopeFall, default south). */
export function slopeFall(map) {
  return map.slopeFall ?? [0, 1];
}

/**
 * ART U2 hachures („Bergstriche“) of one slope rect: short strokes down the fall line, `every` tiles apart across it,
 * a row every `step` tiles down (every other row shifted half a gap, brick bond), only in the top `depth` tiles
 * (ART Y2/Y4), `len` long at the top edge and half as long at the lowest row. Calls
 * fn(x0, y0, x1, y1, u) in px with u = 0 at the top edge … 1 at the end of the stroke band. Path tiles stay free.
 */
export function eachHachure(map, rect, T, fn) {
  const H = THEME.slopeArt;
  const [c0, r0, w, h] = rect;
  const [fx, fy] = slopeFall(map);
  const D = Math.min(fx ? w : h, H.depth); // depth of the stroke band along the fall
  const B = fx ? h : w; // breadth along the top edge
  // tile point of (u down from the top edge, v along it)
  const at = (u, v) => [fx > 0 ? c0 + u : fx < 0 ? c0 + w - u : c0 + v, fy > 0 ? r0 + u : fy < 0 ? r0 + h - u : r0 + v];
  for (let row = 0, u = 0; u < D; row++, u += H.step) {
    const len = H.len * (1 - (0.5 * u) / D);
    for (let i = 0, v0 = H.every / 2 + (row % 2) * (H.every / 2); v0 < B; i++, v0 += H.every) {
      // a little jitter across and in length, so the rows do not form a grid of dashes
      const v = Math.min(B, Math.max(0, v0 + (jitter(row, i, 1) - 0.5) * 2 * H.jitter));
      const l = len * (1 + (jitter(row, i, 2) - 0.5) * 2 * H.jitterLen);
      const [x0, y0] = at(u, v);
      const [x1, y1] = at(Math.min(D, u + l), v);
      if (map.terrainAt(Math.floor((x0 + x1) / 2), Math.floor((y0 + y1) / 2)) === TERRAIN.path) continue;
      fn(x0 * T, y0 * T, x1 * T, y1 * T, u / D);
    }
  }
}

/** Stable pseudo-random number in [0, 1) per hachure (render only). */
function jitter(row, i, k) {
  const x = Math.sin(row * 127.1 + i * 311.7 + k * 74.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Top edge of a slope rect as a line in px: [x0, y0, x1, y1]. */
function topEdge(map, [c0, r0, w, h], T) {
  const [fx, fy] = slopeFall(map);
  if (fx) { const x = (fx < 0 ? c0 + w : c0) * T; return [x, r0 * T, x, (r0 + h) * T]; }
  const y = (fy < 0 ? r0 + h : r0) * T;
  return [c0 * T, y, (c0 + w) * T, y];
}

/**
 * ART U2 „Der Hang als Bergstriche“ (terrain cache): the ground tilts (lighter at the top edge, darker at the bottom),
 * hachures down the fall line, a line on the top edge and at most `fence.n` avalanche fences just below it.
 */
export function drawSlopes(g, map, T) {
  const H = map.day ? THEME.slopeArtDay : THEME.slopeArt; // ART Y2: dark hachures on the light rock
  const [fx, fy] = slopeFall(map);
  g.save();
  for (const rect of map.slopes ?? []) {
    const [c0, r0, w, h] = rect;
    const [ex0, ey0, ex1, ey1] = topEdge(map, rect, T);
    const D = (fx ? w : h) * T;
    const grad = g.createLinearGradient(ex0, ey0, ex0 + fx * D, ey0 + fy * D);
    grad.addColorStop(0, H.lift);
    grad.addColorStop(0.5, THEME.clear);
    grad.addColorStop(1, H.sink);
    g.fillStyle = grad;
    g.fillRect(c0 * T, r0 * T, w * T, h * T);
    // hachures in `fadeSteps` bands: full at the top edge, `fade` × the alpha at the bottom edge
    g.strokeStyle = H.color;
    g.lineWidth = H.w;
    for (let b = 0; b < H.fadeSteps; b++) {
      g.globalAlpha = 1 - ((1 - H.fade) * b) / (H.fadeSteps - 1);
      g.beginPath();
      eachHachure(map, rect, T, (x0, y0, x1, y1, u) => {
        if (Math.min(H.fadeSteps - 1, Math.floor(u * H.fadeSteps)) !== b) return;
        g.moveTo(x0, y0); g.lineTo(x1, y1);
      });
      g.stroke();
    }
    g.globalAlpha = 1;
    g.strokeStyle = H.edge;
    g.lineWidth = H.edgeW;
    g.beginPath(); g.moveTo(ex0, ey0); g.lineTo(ex1, ey1); g.stroke();
    // avalanche fences along the contour, spread over the top edge
    const F = H.fence;
    const B = (fx ? h : w) * T;
    const ax = (ex1 - ex0) / B; // unit along the edge
    const ay = (ey1 - ey0) / B;
    g.strokeStyle = F.color;
    g.lineWidth = F.w;
    g.lineCap = 'round';
    g.beginPath();
    for (let k = 0; k < F.n; k++) {
      const m = ((k + 0.5) / F.n) * B;
      const cx = ex0 + ax * m + fx * F.inset * T;
      const cy = ey0 + ay * m + fy * F.inset * T;
      if (map.terrainAt(Math.floor(cx / T), Math.floor(cy / T)) === TERRAIN.path) continue;
      const half = (F.len / 2) * T;
      g.moveTo(cx - ax * half, cy - ay * half); g.lineTo(cx + ax * half, cy + ay * half);
      for (let i = 0; i < F.posts; i++) { // posts stand downhill
        const s = -half + (i * 2 * half) / (F.posts - 1);
        g.moveTo(cx + ax * s, cy + ay * s); g.lineTo(cx + ax * s + fx * F.post * T, cy + ay * s + fy * F.post * T);
      }
    }
    g.stroke();
    g.lineCap = 'butt';
  }
  g.restore();
}

/**
 * QA-Spaß 08.12. (Ausgeschöpft 6/10: „Ich sehe keinen Tagebau“): the benches of an open pit. map.terraces are the rows
 * of the path treads; the bench of a tile = treads above it (0 = the rim). The pit falls to the bottom: the enemies walk
 * along the lip of a bench and take the ramp (the path down) to the next one.
 */
export function terraceLevel(map, r) {
  let n = 0;
  for (const row of map.terraces) if (r > row) n++;
  return n;
}

/** Each bench a darker band, a light lip at its upper edge (just under the tread), a shadow band below the lip. */
export function drawTerraces(g, map, T) {
  if (!map.terraces) return;
  const S = map.day ? THEME.terraceDay : THEME.terrace; // ART Y3: no black by day
  const W = map.cols * T;
  g.save();
  g.fillStyle = S.shade;
  for (let r = 0; r < map.rows; r++) {
    const L = terraceLevel(map, r);
    if (!L) continue;
    g.globalAlpha = Math.min(1, L * S.step);
    g.fillRect(0, r * T, W, T);
  }
  g.globalAlpha = 1;
  for (const row of map.terraces) {
    const y = (row + 1) * T;
    g.fillStyle = S.shadow;
    g.fillRect(0, y, W, S.shadowW * T);
    g.fillStyle = S.lip;
    g.fillRect(0, y - S.lipW / 2, W, S.lipW);
  }
  g.restore();
}

/** Fade for the transient lesson highlight; no saved state. */
export function slopeFlashStrength(elapsed, duration = CONFIG.anim.slopeFlash.seconds) {
  return elapsed >= 0 && elapsed < duration ? 1 - elapsed / duration : 0;
}

/**
 * The slope lesson: the hachures light up in a band that runs from the top edge down (ART U2). The glacier (winter)
 * has no hachures – there the whole band lights up.
 */
export function drawSlopeFlash(g, map, T, strength) {
  const slopes = map.slopes ?? [];
  if (!(strength > 0) || !slopes.length) return;
  const F = CONFIG.anim.slopeFlash;
  g.save();
  if (map.biome === 'winter') {
    g.globalAlpha = F.alpha * strength;
    g.fillStyle = THEME.steam;
    for (const [col, row, width, height] of slopes) g.fillRect(col * T, row * T, width * T, height * T);
  } else {
    const front = 1 - strength; // 0 = top edge … 1 = bottom edge
    g.strokeStyle = THEME.steam;
    g.lineWidth = THEME.slopeArt.w;
    for (const rect of slopes) {
      eachHachure(map, rect, T, (x0, y0, x1, y1, u) => {
        const a = 1 - Math.abs(u - front) / F.band;
        if (a <= 0) return;
        g.globalAlpha = F.hachureA * a;
        g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      });
    }
  }
  g.restore();
}
