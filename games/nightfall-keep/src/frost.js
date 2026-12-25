// NK-145 render-only: the winter map's own face (Frostmark). A frozen brook with ice shelves, cracks and an open
// dark channel, roads as packed snow tracks with blue wheel ruts and raised snow banks, snowdrifts with a blue
// shadow side, and wolf tracks over the open snow beyond the village. Painted once into the static terrain
// picture (the moving streaks of the open channel live in water.js). Never changes state.
import { THEME } from './theme.js';
import { oval } from './drawing.js';
import { CONFIG } from './config.js';
import { groundAt, distToPolyline, forestReach, hillReach } from './sim/terrain.js';
import { riverCurve } from './water.js';
import { col, crescent, hillOutline, rnd, smoothPath } from './landscape.js';

const TAU = Math.PI * 2;

/** Beyond this distance from the keep nobody ever builds: the wolf tracks run only there. */
export function frostOutside(T) {
  return T.buildRadius + CONFIG.castle.stages.at(-1).ground + THEME.frost.villageMargin;
}

/** Where the wind leaves snow: one spot [x, y, r, kind] behind each obstacle (forest clumps, hills, the keep), on its lee side. */
function leeSpots(T) {
  const F = THEME.frost;
  const spots = [[0, 0, F.keepLee, 'keep']];
  // NK-182/185: a forest's or hill's lee starts at its edge downwind (bays, tongues, ridges).
  const wind = Math.atan2(F.wind[1], F.wind[0]);
  T.hills.forEach((h) => spots.push([h[0], h[1], hillReach(h, wind), 'hill']));
  T.forests.forEach((f) => { const r = forestReach(f, wind); spots.push([f[0], f[1], r, 'forest']); spots.push([f[0], f[1], r * 0.8, 'forest']); });
  return spots;
}

/**
 * Where the snow cover lies, all off the roads and the water: drifts [x, y, size, angle] in the lee of forest, hills
 * and keep (never more than `perCell` in one iPad picture cell), and beyond `frostOutside` wolf tracks
 * [[x, y, angle], ...] (one print pair per entry). `roads` as [[x, y], ...].
 */
export function frostSpots(T, roads, reach) {
  const F = THEME.frost;
  const open = (x, y, gap) => groundAt(T, x, y) === 'meadow' && !roads.some((road) => distToPolyline(road, x, y) < gap)
    && distToPolyline(T.river.pts, x, y) > T.river.width / 2 + gap;
  const spots = { drifts: [], tracks: [] };
  const [wx, wy] = F.wind; const wind = Math.atan2(wy, wx);
  const cells = new Map();
  leeSpots(T).forEach(([ox, oy, r, kind], i) => {
    const s = (F.driftSize[0] + rnd(i, 53) * (F.driftSize[1] - F.driftSize[0])) * F.leeScale[kind];
    const across = (rnd(i, 52) * 2 - 1) * F.leeSpread * r;
    const behind = r + F.leeGap + s * (0.5 + rnd(i, 51) * 0.4);
    const x = ox + wx * behind - wy * across; const y = oy + wy * behind + wx * across;
    if (Math.abs(x) > reach || Math.abs(y) > reach || !open(x, y, F.clearRoad + s * 0.6)) return;
    const cell = `${Math.floor(x / F.cell[0])},${Math.floor(y / F.cell[1])}`;
    if ((cells.get(cell) ?? 0) >= F.perCell || spots.drifts.some(([u, v]) => Math.hypot(u - x, v - y) < F.driftGap)) return;
    cells.set(cell, (cells.get(cell) ?? 0) + 1);
    spots.drifts.push([x, y, s, wind + (rnd(i, 54) - 0.5) * 0.5]);
  });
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

/**
 * NK-150: where a late road crosses the frozen brook there is no bridge. The ice is solid across the whole stream
 * (the open channel froze over) and a trodden snow track with footprints runs over it.
 */
export function paintIceCrossing(c, x, y, ux, uy, length, t, river) {
  const F = THEME.frost;
  const open = river.width * F.channel;
  c.save();
  c.beginPath(); c.arc(x, y, length / 2 + F.iceCross.reach, 0, TAU); c.clip();
  // Repaint the brook under the road, then close the channel with fresh light ice.
  smoothPath(c, river.pts);
  c.strokeStyle = col('bank', t); c.lineWidth = river.width + 14; c.stroke();
  paintIce(c, river, t);
  smoothPath(c, river.pts);
  c.strokeStyle = col('iceShade', t, 0.5); c.lineWidth = open + F.rim * 2.6; c.stroke();
  c.strokeStyle = col('iceLight', t); c.lineWidth = open + F.rim; c.stroke();
  c.restore();
  c.save();
  c.translate(x, y); c.rotate(Math.atan2(uy, ux));
  const half = river.width / 2 + 9;
  // A soft trodden band (round ends, no hard edge), then footprints in two lines across the ice.
  c.lineCap = 'round';
  for (const [key, w, a] of [['iceShade', 0.62, 0.35], ['snowTrack', 0.5, 0.85]]) {
    c.strokeStyle = col(key, t, a); c.lineWidth = F.track * w;
    c.beginPath(); c.moveTo(-half, 0); c.lineTo(half, 0); c.stroke();
  }
  for (let d = -half + 4, k = 0; d < half - 2; d += F.iceCross.step, k++) {
    oval(c, d, k % 2 ? 3.5 : -3.5, 3, 1.8, col('iceShade', t));
  }
  c.restore();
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

/** A snow hill (Art 14.12.): a cast shadow to the bottom right, snow lit from the top left fading softly into a blue
 *  shade side, a bright crest on the light rim and a few dry stalks – darker on the whole than the open snow around it. */
export function snowHill(c, h, t, i) {
  const [x, y, r] = h;
  const H = THEME.frost.hill;
  c.fillStyle = col('snowShade', t, H.castAlpha);
  hillOutline(c, h, 1.02, r * H.cast[0], r * H.cast[1]);
  c.fill();
  const body = c.createLinearGradient(x - r * 0.75, y - r * 0.85, x + r * 0.7, y + r * 0.85);
  body.addColorStop(0, col('snowLit', t));
  body.addColorStop(0.45, col('meadow', t));
  body.addColorStop(1, col('snowShade', t));
  c.fillStyle = body;
  hillOutline(c, h);
  c.fill();
  for (const [shift, alpha] of H.flank) crescent(c, h, 1, 0, 0, -shift, col('snowShade', t, alpha));
  crescent(c, h, 1, 0, 0, H.rim, col('snowLit', t, H.rimAlpha));
  c.strokeStyle = col('tuft', t, 0.9); c.lineWidth = 1.1; c.lineCap = 'round';
  c.beginPath();
  for (let k = 0; k < H.stalks; k++) {
    const a = rnd(i * 17 + k, 3) * Math.PI - Math.PI * 0.9; const d = hillReach(h, a) * (0.3 + rnd(i * 17 + k, 4) * 0.45);
    const sx = x + Math.cos(a) * d; const sy = y + Math.sin(a) * d;
    for (const lean of [-2, 0, 2]) { c.moveTo(sx, sy); c.lineTo(sx + lean, sy - 5 - rnd(k, lean + 9) * 3); }
  }
  c.stroke();
}

/** Snowdrifts with a sunlit crest (light from the top left) and a blue shadow side; wolf prints beyond the village. */
export function paintFrostCover(c, T, t, roads, reach) {
  const { drifts, tracks } = frostSpots(T, roads, reach);
  // A lee drift: a tongue of snow blown out behind the obstacle – round head, long tapering tail along the wind,
  // a blue shadow under its lower right edge and a glint on the lit head (light from the top left).
  const tongue = (x, y, s, a, dx, dy) => {
    c.save(); c.translate(x + dx, y + dy); c.rotate(a);
    c.beginPath();
    c.moveTo(-s * 0.35, 0);
    c.quadraticCurveTo(-s * 0.35, -s * 0.3, 0, -s * 0.28);
    c.quadraticCurveTo(s * 0.8, -s * 0.18, s * 1.5, s * 0.02);
    c.quadraticCurveTo(s * 0.7, s * 0.24, 0, s * 0.26);
    c.quadraticCurveTo(-s * 0.35, s * 0.26, -s * 0.35, 0);
    c.fill(); c.restore();
  };
  for (const [x, y, s, a] of drifts) {
    c.fillStyle = col('iceShade', t, 0.5); tongue(x, y, s, a, s * 0.08, s * 0.12);
    c.fillStyle = col('snowBright', t); tongue(x, y, s, a, 0, 0);
    oval(c, x - s * 0.08, y - s * 0.1, s * 0.3, s * 0.08, col('snowGlint', t, 0.9), a);
  }
  for (const line of tracks) {
    for (const [x, y, a] of line) {
      const nx = -Math.sin(a) * 3; const ny = Math.cos(a) * 3;
      for (const k of [-1, 1]) oval(c, x + nx * k + Math.cos(a) * k * 2, y + ny * k + Math.sin(a) * k * 2, 1.6, 1.2, col('iceShade', t, 0.85), a);
    }
  }
}
