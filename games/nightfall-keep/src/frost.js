// NK-145 render-only: the winter map's own face (Frostmark). A frozen brook with ice shelves, cracks and an open
// dark channel, roads as packed snow tracks with blue wheel ruts and raised snow banks, snowdrifts with a blue
// shadow side, and wolf tracks over the open snow beyond the village. Painted once into the static terrain
// picture (the moving streaks of the open channel live in water.js). Never changes state.
import { THEME } from './theme.js';
import { oval } from './drawing.js';
import { CONFIG } from './config.js';
import { groundAt, distToPolyline } from './sim/terrain.js';
import { riverCurve } from './water.js';
import { col, rnd, smoothPath } from './landscape.js';

const TAU = Math.PI * 2;

/** Beyond this distance from the keep nobody ever builds: the wolf tracks run only there. */
export function frostOutside(T) {
  return T.buildRadius + CONFIG.castle.buildGrowth.at(-1) + THEME.frost.villageMargin;
}

/**
 * Where the snow cover lies, all off the roads and the water: drifts [x, y, size, angle] on open ground,
 * and beyond `frostOutside` wolf tracks [[x, y, angle], ...] (one print pair per entry). `roads` as [[x, y], ...].
 */
export function frostSpots(T, roads, reach) {
  const F = THEME.frost;
  const open = (x, y, gap) => groundAt(T, x, y) === 'meadow' && !roads.some((road) => distToPolyline(road, x, y) < gap)
    && distToPolyline(T.river.pts, x, y) > T.river.width / 2 + gap;
  const spots = { drifts: [], tracks: [] };
  for (let i = 0; i < F.drifts; i++) {
    const x = (rnd(i, 51) * 2 - 1) * reach; const y = (rnd(i, 52) * 2 - 1) * reach;
    const s = F.driftSize[0] + rnd(i, 53) * (F.driftSize[1] - F.driftSize[0]);
    if (open(x, y, F.clearRoad + s * 0.6)) spots.drifts.push([x, y, s, (rnd(i, 54) - 0.5) * 0.6]);
  }
  // Wolf tracks: a few wandering lines of prints; a print is left out where it would land on a road or in water.
  const outside = frostOutside(T);
  for (let w = 0; w < F.tracks; w++) {
    const a0 = rnd(w, 61) * TAU; const d0 = outside + rnd(w, 62) * F.trackReach;
    let x = Math.cos(a0) * d0; let y = Math.sin(a0) * d0; let a = rnd(w, 63) * TAU;
    const line = [];
    for (let k = 0; k < F.trackPrints; k++) {
      a += Math.sin(k * 0.4 + w) * F.trackWander;
      x += Math.cos(a) * F.trackStep; y += Math.sin(a) * F.trackStep;
      if (Math.hypot(x, y) > outside && open(x, y, F.clearRoad * 0.5)) line.push([x, y, a]);
    }
    if (line.length) spots.tracks.push(line);
  }
  return spots;
}

/** The frozen brook: ice from bank to bank, a lighter rim at the open water, the dark channel, cracks and snow on the ice. */
export function paintIce(c, river, t) {
  const F = THEME.frost;
  const open = river.width * F.channel;
  smoothPath(c, river.pts);
  c.strokeStyle = col('ice', t); c.lineWidth = river.width; c.stroke();
  c.strokeStyle = col('iceShade', t, 0.6); c.lineWidth = open + F.rim * 2.6; c.stroke();
  c.strokeStyle = col('iceLight', t); c.lineWidth = open + F.rim; c.stroke();
  c.strokeStyle = col('water', t); c.lineWidth = open; c.stroke();
  c.strokeStyle = col('waterLight', t, 0.3); c.lineWidth = open * 0.3; c.stroke();
  // Cracks and snow patches on the two ice shelves.
  const curve = riverCurve(river.pts, F.crackStep);
  const shelf = (river.width - open) / 2;
  c.lineCap = 'round'; c.lineJoin = 'round';
  curve.forEach(([x, y, nx, ny], i) => {
    const side = i % 2 ? 1 : -1;
    const off = open / 2 + F.rim + rnd(i, 71) * (shelf - F.rim);
    const px = x + nx * off * side; const py = y + ny * off * side;
    if (rnd(i, 72) < F.snowOnIce) {
      oval(c, px, py, 5 + rnd(i, 73) * 7, 2 + rnd(i, 74) * 2, col('snowBright', t, 0.85), Math.atan2(nx, -ny));
      return;
    }
    // A crack: three short zigzag steps from near the open water towards the bank.
    c.strokeStyle = col('iceShade', t, 0.9); c.lineWidth = 1.1;
    c.beginPath(); c.moveTo(px, py);
    let qx = px; let qy = py;
    for (let k = 1; k <= 3; k++) {
      const along = (rnd(i * 3 + k, 75) - 0.5) * 9; const out = shelf * 0.18;
      qx += -ny * along + nx * out * side; qy += nx * along + ny * out * side;
      c.lineTo(qx, qy);
    }
    c.stroke();
  });
}

/** Roads as packed snow: a blue drop at the raised snow banks, a pale track, blue wheel ruts, a little grit showing through. */
export function paintSnowRoads(c, T, t, roads) {
  const F = THEME.frost;
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [width, key, a] of [[F.bank, 'snowBright', 0.9], [F.track + 3, 'iceShade', 0.35], [F.track, 'snowTrack', 1]]) {
    c.strokeStyle = col(key, t, a); c.lineWidth = width;
    for (const road of roads) { smoothPath(c, road); c.stroke(); }
  }
  roads.forEach((road, r) => {
    for (let i = 1; i < road.length; i++) {
      const [ax, ay] = road[i - 1]; const [bx, by] = road[i];
      const len = Math.hypot(bx - ax, by - ay); const ux = (bx - ax) / len; const uy = (by - ay) / len;
      for (let d = 6; d < len; d += F.gritEvery) {
        const j = r * 3000 + i * 300 + d;
        const side = (rnd(j, 81) - 0.5) * F.track * 0.7;
        oval(c, ax + ux * d - uy * side, ay + uy * d + ux * side, 3 + rnd(j, 82) * 5, 1.4 + rnd(j, 83), col('lane', t, 0.45), Math.atan2(uy, ux));
      }
    }
  });
  c.strokeStyle = col('rut', t, 0.55); c.lineWidth = 4;
  c.setLineDash([120, 8, 60, 14]);
  for (const road of roads) {
    for (const side of [-6.5, 6.5]) {
      const line = road.map(([x, y], k) => {
        const [px, py] = road[Math.max(0, k - 1)]; const [qx, qy] = road[Math.min(road.length - 1, k + 1)];
        const len = Math.hypot(qx - px, qy - py) || 1;
        return [x - (qy - py) / len * side, y + (qx - px) / len * side];
      });
      smoothPath(c, line); c.stroke();
    }
  }
  c.setLineDash([]);
}

/** Snowdrifts with a sunlit crest (light from the top left) and a blue shadow side; wolf prints beyond the village. */
export function paintFrostCover(c, T, t, roads, reach) {
  const { drifts, tracks } = frostSpots(T, roads, reach);
  // A drift: two overlapping wind-blown lobes, a thin blue shadow at the lee foot, a glint on the crest.
  for (const [x, y, s, a] of drifts) {
    const k = 0.45 + rnd(x, y) * 0.3;
    oval(c, x + s * 0.12, y + s * 0.14, s * 0.95, s * 0.22, col('iceShade', t, 0.38), a);
    oval(c, x, y, s * 0.9, s * 0.26, col('snowBright', t), a);
    oval(c, x + s * 0.35, y - s * 0.05, s * k, s * 0.2, col('snowBright', t), a);
    oval(c, x - s * 0.15, y - s * 0.1, s * 0.55, s * 0.08, col('snowGlint', t, 0.9), a);
  }
  for (const line of tracks) {
    for (const [x, y, a] of line) {
      const nx = -Math.sin(a) * 3; const ny = Math.cos(a) * 3;
      for (const k of [-1, 1]) oval(c, x + nx * k + Math.cos(a) * k * 2, y + ny * k + Math.sin(a) * k * 2, 1.6, 1.2, col('iceShade', t, 0.85), a);
    }
  }
}
