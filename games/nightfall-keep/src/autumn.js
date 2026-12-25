// NK-149 render-only: Steinkrone's autumn face. Leaf carpets on the rim of every forest, loose leaves on the meadow,
// leaf heaps blown to the roadside beyond the village. Painted once into the static terrain picture (the falling
// leaves live in landscape.js drawWeather). Never changes state.
import { THEME } from './theme.js';
import { oval } from './drawing.js';
import { CONFIG } from './config.js';
import { groundAt, distToPolyline, forestReach, hillReach } from './sim/terrain.js';
import { col, rnd } from './landscape.js';

const TAU = Math.PI * 2;
const LEAVES = ['leafGold', 'leaf', 'leafRed', 'leafBrown'];

/** Beyond this distance from the keep nobody ever builds: the leaf heaps lie only there. */
export function autumnOutside(T) {
  return T.buildRadius + CONFIG.castle.stages.at(-1).ground + THEME.autumn.villageMargin;
}

/**
 * Where the leaves lie, all on open ground and off the roads: carpets [x, y, r] just beyond each forest edge,
 * loose leaves [x, y, angle, colour index] on the meadow, and beyond `autumnOutside` heaps [x, y, size] beside the roads.
 * `roads` as [[x, y], ...].
 */
export function leafSpots(T, roads, reach) {
  const A = THEME.autumn;
  const open = (x, y, gap) => (groundAt(T, x, y) === 'meadow' || groundAt(T, x, y) === 'hill')
    && !roads.some((road) => distToPolyline(road, x, y) < gap)
    && distToPolyline(T.river.pts, x, y) > T.river.width / 2 + gap;
  const spots = { carpets: [], loose: [], heaps: [] };
  // The wind piles leaves on the rim of forests, at the foot of hills and beside rocks.
  const rims = [...T.forests.map((f) => [...f, A.perForest, 1, f]), ...T.hills.map((h) => [...h, A.perHill, 0.85, null, h]),
    ...T.rocks.map((r) => [...r, A.perRock, 1])];
  rims.forEach(([fx, fy, r, n, foot, forest, hill], i) => {
    if (Math.hypot(fx, fy) - r > reach) return;
    for (let k = 0; k < n; k++) {
      const a = rnd(i * 13 + k, 91) * TAU;
      const cr = A.carpetR[0] + rnd(i * 13 + k, 92) * (A.carpetR[1] - A.carpetR[0]);
      const d = (forest ? forestReach(forest, a) : hill ? hillReach(hill, a) : r) * foot + rnd(i * 13 + k, 93) * A.rim;
      const x = fx + Math.cos(a) * d; const y = fy + Math.sin(a) * d * 0.85;
      if (open(x, y, A.clearRoad + cr * 0.4)) spots.carpets.push([x, y, cr]);
    }
  });
  for (let i = 0; i < A.scatter; i++) {
    const x = (rnd(i, 94) * 2 - 1) * reach; const y = (rnd(i, 95) * 2 - 1) * reach;
    // Loose leaves lie in small groups of three.
    for (let k = 0; k < 3; k++) {
      const lx = x + (rnd(i * 3 + k, 104) - 0.5) * 18; const ly = y + (rnd(i * 3 + k, 105) - 0.5) * 10;
      if (open(lx, ly, A.clearRoad)) spots.loose.push([lx, ly, rnd(i * 3 + k, 96) * TAU, (i + k) % LEAVES.length]);
    }
  }
  const outside = autumnOutside(T);
  roads.forEach((road, ri) => {
    for (let i = 1, j = 0; i < road.length; i++) {
      const [ax, ay] = road[i - 1]; const [bx, by] = road[i];
      const len = Math.hypot(bx - ax, by - ay); const ux = (bx - ax) / len; const uy = (by - ay) / len;
      for (let d = A.heapEvery / 2; d < len; d += A.heapEvery, j++) {
        const side = (j + ri) % 2 ? 1 : -1;
        const x = ax + ux * d - uy * A.roadSide * side; const y = ay + uy * d + ux * A.roadSide * side;
        if (Math.hypot(x, y) < outside || !open(x, y, A.roadSide - 4)) continue;
        spots.heaps.push([x, y, A.heapSize[0] + rnd(j + ri * 31, 97) * (A.heapSize[1] - A.heapSize[0])]);
      }
    }
  });
  return spots;
}

function leaf(c, x, y, a, key, t, s = THEME.autumn.leaf) {
  oval(c, x, y, s, s * 0.55, col(key, t), a);
}

/** NK-149: the autumn cover (see leafSpots). */
export function paintLeafCover(c, T, t, roads, reach) {
  const A = THEME.autumn;
  const { carpets, loose, heaps } = leafSpots(T, roads, reach);
  carpets.forEach(([x, y, r], i) => {
    // A faint brown wash under the carpet, then the leaves, densest in the middle.
    oval(c, x, y, r, r * 0.5, col('leafBrown', t, 0.16));
    for (let k = 0; k < A.carpetLeaves; k++) {
      const a = rnd(i * 53 + k, 98) * TAU; const d = Math.sqrt(rnd(i * 53 + k, 99)) * r;
      leaf(c, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5, a * 3, LEAVES[k % LEAVES.length], t);
    }
  });
  for (const [x, y, a, k] of loose) leaf(c, x, y, a, LEAVES[k], t);
  heaps.forEach(([x, y, s], i) => {
    oval(c, x + s * 0.3, y + s * 0.35, s * 1.15, s * 0.42, col('hillShade', t, 0.5));
    oval(c, x, y, s, s * 0.6, col('leafBrown', t));
    oval(c, x - s * 0.1, y - s * 0.12, s * 0.8, s * 0.45, col('leafDark', t));
    for (let k = 0; k < 9; k++) {
      leaf(c, x + (rnd(i * 17 + k, 101) - 0.5) * s * 1.6, y + (rnd(i * 17 + k, 102) - 0.6) * s * 0.9,
        rnd(i * 17 + k, 103) * TAU, LEAVES[k % 3], t, 2.8);
    }
  });
}

/** Per frame: a few leaves tumbling down over the village (Steinkrone). */
export function drawFallingLeaves(ctx, now, t) {
  const W = THEME.weather;
  const span = W.area * 2;
  for (let i = 0; i < W.leaves; i++) {
    const x = ((rnd(i, 1) * span + Math.sin(now * 0.8 + i) * W.leafSway + now * 10) % span) - W.area;
    const y = ((rnd(i, 2) * span + now * W.leafSpeed * (0.7 + rnd(i, 3) * 0.6)) % span) - W.area;
    const s = W.leafSize[0] + rnd(i, 4) * (W.leafSize[1] - W.leafSize[0]);
    // The leaf turns over as it falls: its width breathes with the spin.
    const spin = now * (1.5 + rnd(i, 5)) + i;
    oval(ctx, x, y, s, s * (0.25 + 0.35 * Math.abs(Math.sin(spin))), col(LEAVES[i % 3], t, 0.9), spin * 0.6);
  }
}
