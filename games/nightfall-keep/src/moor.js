// NK-144 render-only: the moor's own face (Nebelmoor). Dark bog pools with a peat rim, reeds and cattails,
// lily pads, cotton grass, grass tussocks, dead snags beyond the village and plank walks where the roads cross
// the open moor. Painted once into the static terrain picture. Never changes state.
import { THEME } from './theme.js';
import { oval } from './drawing.js';
import { CONFIG } from './config.js';
import { groundAt, distToPolyline } from './sim/terrain.js';
import { blob, col, rnd } from './landscape.js';

const TAU = Math.PI * 2;

/** Beyond this distance from the keep nobody ever builds: snags and plank walks only grow there. */
export function moorOutside(T) {
  return T.buildRadius + CONFIG.castle.buildGrowth.at(-1) + THEME.moor.villageMargin;
}

/**
 * Where the moor's cover grows, all off the roads and on open ground: reeds [x, y, size, cattail] on the rim of each
 * pool, lily pads [x, y, size] in it, cotton grass [x, y], tussocks [x, y, size], and only beyond `moorOutside`
 * dead snags [x, y, size]. `roads` as [[x, y], ...].
 */
export function moorSpots(T, roads, reach) {
  const M = THEME.moor;
  const clear = (x, y, gap) => !roads.some((road) => distToPolyline(road, x, y) < gap);
  const open = (x, y, gap) => (groundAt(T, x, y) === 'meadow' || groundAt(T, x, y) === 'hill') && clear(x, y, gap);
  const spots = { reeds: [], lilies: [], cotton: [], tussocks: [], snags: [] };
  (T.pools ?? []).forEach(([px, py, r], i) => {
    // Reeds stand in a few clumps on the rim, mostly on the far side; the near side stays open so the water shows.
    const clumps = M.reedClumps + Math.floor(r / M.reedPerRadius);
    for (let k = 0; k < clumps; k++) {
      const j = i * 97 + k;
      const a = -Math.PI / 2 + (rnd(j, 1) - 0.5) * TAU * (k % 3 === 2 ? 1 : 0.6);
      const near = Math.sin(a) > 0.3;
      const count = (near ? 2 : 4) + Math.floor(rnd(j, 2) * 4);
      for (let q = 0; q < count; q++) {
        const b = a + (rnd(j * 13 + q, 3) - 0.5) * M.clumpSpread * 30 / r;
        const d = r * (0.8 + rnd(j * 13 + q, 4) * 0.18);
        const x = px + Math.cos(b) * d; const y = py + Math.sin(b) * d * M.squash;
        const size = (near ? 7 : 10) + rnd(j * 13 + q, 5) * 9;
        if (clear(x, y, M.clearRoad)) spots.reeds.push([x, y, size, rnd(j * 13 + q, 6) < M.cattails]);
      }
    }
    for (let k = 0; k < Math.round(r / M.lilyEvery); k++) {
      const a = rnd(i * 13 + k, 5) * TAU; const d = r * (0.25 + rnd(i * 13 + k, 6) * 0.45);
      spots.lilies.push([px + Math.cos(a) * d, py + Math.sin(a) * d * M.squash * 0.9, 4 + rnd(i * 13 + k, 7) * 3]);
    }
    // Cotton grass likes the wet ground right around a pool.
    for (let k = 0; k < M.cottonPerPool; k++) {
      const a = rnd(i * 17 + k, 8) * TAU; const d = r + 8 + rnd(i * 17 + k, 9) * M.cottonReach;
      const x = px + Math.cos(a) * d; const y = py + Math.sin(a) * d * 0.9;
      if (open(x, y, M.clearRoad)) spots.cotton.push([x, y]);
    }
  });
  const at = (i, k) => [(rnd(i, k) * 2 - 1) * reach, (rnd(i, k + 1) * 2 - 1) * reach];
  for (let i = 0; i < M.cotton; i++) { const [x, y] = at(i, 21); if (open(x, y, M.clearRoad)) spots.cotton.push([x, y]); }
  for (let i = 0; i < M.tussocks; i++) {
    const [x, y] = at(i, 31);
    if (open(x, y, M.clearRoad)) spots.tussocks.push([x, y, 6 + rnd(i, 33) * 6]);
  }
  const outside = moorOutside(T);
  for (let i = 0; i < M.snags; i++) {
    const [x, y] = at(i, 41);
    if (Math.hypot(x, y) > outside && open(x, y, M.clearRoad + 10)) spots.snags.push([x, y, 16 + rnd(i, 43) * 10]);
  }
  return spots;
}

/** Peat stains under the moor: dark earth that fades out, mostly around the pools. Painted before the roads. */
export function paintPeat(c, T, t) {
  const M = THEME.moor;
  (T.pools ?? []).forEach(([x, y, r], i) => {
    const s = r * M.peatSpread;
    const wash = c.createRadialGradient(x, y, r * 0.6, x, y, s);
    wash.addColorStop(0, col('peat', t, 0.42)); wash.addColorStop(1, col('peat', t, 0));
    c.fillStyle = wash;
    blob(c, x, y, s, i + 300); c.fill();
  });
}

/** The bog pools and the moor's cover. Painted after the meadow flowers, before rocks and forests. */
export function paintMoor(c, T, t, roads, reach) {
  const { reeds, lilies, cotton, tussocks, snags } = moorSpots(T, roads, reach);
  for (const [x, y, s] of tussocks) tussock(c, x, y, s, t);
  (T.pools ?? []).forEach((p, i) => pool(c, p, t, i));
  for (const [x, y, s] of lilies) lily(c, x, y, s, t);
  // Reeds back to front, so the near ones overlap the far ones.
  for (const [x, y, s, cattail] of reeds.slice().sort((a, b) => a[1] - b[1])) reed(c, x, y, s, cattail, t);
  for (const [x, y] of cotton) cottonGrass(c, x, y, t);
  for (const [x, y, s] of snags) snag(c, x, y, s, t);
}

/** The outline of a pool: a main lobe and two side lobes (all inside radius r), seen from above at a slant. */
function poolPath(c, r, i, grow) {
  const M = THEME.moor;
  c.beginPath();
  blob(c, 0, 0, r * M.lobe * grow, i + 200, false);
  for (let k = 0; k < 2; k++) {
    const a = rnd(i, 210 + k) * TAU; const off = r * M.lobeOff;
    blob(c, Math.cos(a) * off, Math.sin(a) * off, r * M.sideLobe * grow, i + 220 + k, false);
  }
}

/** A bog pool: a soft peat rim, a muddy shallow band, dark still water that is deeper in the middle, the sky from the top left. */
function pool(c, [x, y, r], t, i) {
  const M = THEME.moor;
  c.save();
  c.translate(x, y); c.scale(1, M.squash);
  const rim = c.createRadialGradient(0, 0, r * 0.7, 0, 0, r * 1.12);
  rim.addColorStop(0, col('peat', t)); rim.addColorStop(1, col('peat', t, 0));
  c.fillStyle = rim; poolPath(c, r, i, 1.18); c.fill();
  c.fillStyle = col('bogShallow', t); poolPath(c, r, i, 1); c.fill();
  c.fillStyle = col('bog', t); poolPath(c, r, i, 0.86); c.fill();
  const deep = c.createRadialGradient(r * 0.08, r * 0.1, 0, r * 0.08, r * 0.1, r * 0.75);
  deep.addColorStop(0, col('bogDeep', t, 0.9)); deep.addColorStop(1, col('bogDeep', t, 0));
  c.fillStyle = deep; poolPath(c, r, i, 0.86); c.fill();
  // The sky in the water: a light band on the far (upper left) side and a short glint.
  poolPath(c, r, i, 0.86); c.clip();
  oval(c, -r * 0.2, -r * 0.5, r * 0.8, r * 0.22, col('bogLight', t, 0.3), -0.12);
  oval(c, -r * 0.3, -r * 0.55, r * 0.32, r * 0.07, col('bogLight', t, 0.65), -0.12);
  c.restore();
}

/** A floating lily pad with its notch; every third one flowers. */
function lily(c, x, y, s, t) {
  c.fillStyle = col('lily', t);
  c.beginPath(); c.moveTo(x, y); c.ellipse(x, y, s, s * 0.6, 0, 0.35, TAU - 0.35); c.closePath(); c.fill();
  oval(c, x - s * 0.3, y - s * 0.2, s * 0.4, s * 0.18, col('lilyLight', t, 0.8));
  if (rnd(x, y) < 0.33) { oval(c, x + s * 0.2, y - s * 0.15, 2.2, 1.6, col('cotton', t)); oval(c, x + s * 0.2, y - s * 0.2, 0.9, 0.7, col('flower', t)); }
}

/** A reed clump: five slim blades leaning outwards, a cattail with a brown head among some. */
function reed(c, x, y, s, cattail, t) {
  oval(c, x + s * 0.15, y + 1, s * 0.35, s * 0.12, col('peatDark', t, 0.5));
  c.lineCap = 'round';
  c.strokeStyle = col('reed', t); c.lineWidth = 1.5;
  c.beginPath();
  for (let k = -2; k <= 2; k++) {
    c.moveTo(x + k * 1.4, y);
    c.quadraticCurveTo(x + k * 1.8, y - s * 0.6, x + k * s * 0.22 + 1, y - s * (1.1 - Math.abs(k) * 0.12));
  }
  c.stroke();
  c.strokeStyle = col('reedLight', t, 0.85); c.lineWidth = 1;
  c.beginPath(); c.moveTo(x - 1, y); c.quadraticCurveTo(x - 2, y - s * 0.6, x - s * 0.3, y - s * 0.95); c.stroke();
  if (!cattail) return;
  c.strokeStyle = col('reed', t); c.lineWidth = 1.2;
  c.beginPath(); c.moveTo(x + 1, y); c.lineTo(x + 2, y - s * 1.45); c.stroke();
  oval(c, x + 1.8, y - s * 1.15, 1.9, s * 0.2, col('reedHead', t));
}

/** Cotton grass: three thin stalks with white tufts. */
function cottonGrass(c, x, y, t) {
  c.strokeStyle = col('reed', t, 0.9); c.lineWidth = 1;
  c.beginPath();
  for (const [dx, h] of [[-2.5, 8], [0, 11], [2.5, 7]]) { c.moveTo(x + dx * 0.4, y); c.lineTo(x + dx, y - h); }
  c.stroke();
  for (const [dx, h] of [[-2.5, 8], [0, 11], [2.5, 7]]) {
    oval(c, x + dx + 0.4, y - h + 0.4, 2.1, 1.7, col('peatDark', t, 0.25));
    oval(c, x + dx, y - h, 2, 1.7, col('cotton', t));
  }
}

/** A grass tussock: a round mound of olive grass with a shadow foot and blades on top. */
function tussock(c, x, y, s, t) {
  oval(c, x + s * 0.2, y + s * 0.3, s, s * 0.4, col('peat', t, 0.45));
  oval(c, x, y, s * 0.85, s * 0.5, col('meadowDark', t));
  oval(c, x - s * 0.2, y - s * 0.15, s * 0.5, s * 0.25, col('reed', t, 0.7));
  c.strokeStyle = col('reed', t, 0.9); c.lineWidth = 1.1; c.lineCap = 'round';
  c.beginPath();
  for (let k = -2; k <= 2; k++) { c.moveTo(x + k * s * 0.25, y - s * 0.2); c.lineTo(x + k * s * 0.42, y - s * (0.75 - Math.abs(k) * 0.12)); }
  c.stroke();
}

/** A dead snag: a pale bare trunk with two crooked branches and a shadow, leaning a little. */
function snag(c, x, y, s, t) {
  const lean = (rnd(x, y) - 0.5) * s * 0.3;
  oval(c, x + s * 0.5, y + s * 0.12, s * 0.7, s * 0.18, col('hillShade', t, 0.45));
  c.lineCap = 'round';
  c.strokeStyle = col('snagDark', t); c.lineWidth = Math.max(2.5, s * 0.16);
  c.beginPath(); c.moveTo(x + 1, y); c.lineTo(x + lean + 1, y - s * 1.4); c.stroke();
  c.strokeStyle = col('snag', t); c.lineWidth = Math.max(1.8, s * 0.1);
  c.beginPath(); c.moveTo(x, y); c.lineTo(x + lean, y - s * 1.4);
  c.moveTo(x + lean * 0.5, y - s * 0.7); c.lineTo(x + lean * 0.5 - s * 0.35, y - s * 1.05);
  c.moveTo(x + lean * 0.75, y - s * 1.0); c.lineTo(x + lean * 0.75 + s * 0.3, y - s * 1.3);
  c.stroke();
  oval(c, x - 2, y + 0.5, 3, 1.4, col('reed', t, 0.8));
}

/**
 * Plank walks: where a road runs over the open moor (beyond `moorOutside`, off the bridge), the earth track is laid
 * with cross planks between two side beams. Painted over the roads, before the bridges.
 */
export function paintBoardwalks(c, T, t, roads) {
  const M = THEME.moor;
  const outside = moorOutside(T);
  const { river } = T;
  const w = M.walkWidth / 2;
  roads.forEach((road, r) => {
    let n = 0;
    for (let i = 1; i < road.length; i++) {
      const [ax, ay] = road[i - 1]; const [bx, by] = road[i];
      const len = Math.hypot(bx - ax, by - ay); const ux = (bx - ax) / len; const uy = (by - ay) / len;
      for (let d = 0; d < len; d += M.plank, n++) {
        const x = ax + ux * d; const y = ay + uy * d;
        if (Math.hypot(x, y) < outside || distToPolyline(river.pts, x, y) < river.width / 2 + M.bridgeGap) continue;
        // Every plank a little different: length, shade and a few missing ones.
        const j = r * 5000 + n;
        if (rnd(j, 1) < M.missing) continue;
        const half = w + (rnd(j, 2) - 0.5) * 3;
        const sx = x - uy * half; const sy = y + ux * half; const ex = x + uy * half; const ey = y - ux * half;
        c.strokeStyle = col('plankDark', t); c.lineWidth = M.plank - M.plankGap + 1.2;
        c.beginPath(); c.moveTo(sx + 0.6, sy + 0.9); c.lineTo(ex + 0.6, ey + 0.9); c.stroke();
        c.strokeStyle = col(rnd(j, 3) < 0.5 ? 'plank' : 'plankLight', t); c.lineWidth = M.plank - M.plankGap;
        c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.stroke();
        if (n % M.postEvery === 0) for (const [px, py] of [[sx, sy], [ex, ey]]) oval(c, px, py, 2.6, 2.2, col('plankDark', t));
      }
    }
  });
}
