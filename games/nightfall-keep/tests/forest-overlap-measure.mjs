// NK-086 measurement: sample legal farm centres and approximate tree crowns as circles.
// The tree positions reproduce the current static landscape drawing; overlap is a geometric proxy,
// not a pixel-perfect collision test. Run from the repository root with Node.
import { CONFIG } from '../src/config.js';
import { rnd } from '../src/landscape.js';
import { createState } from '../src/sim/state.js';
import { inspectSite } from '../src/sim/placement.js';
const state = createState(1, 'normal', 'graupass');
const terrain = CONFIG.campaigns.graupass.terrain;
const trees = [];
terrain.forests.forEach(([fx, fy, r], i) => {
  for (let gx = -r; gx <= r; gx += 27) for (let gy = -r; gy <= r; gy += 24) {
    const j = i * 1000 + (gx + r) * 7 + gy;
    const x = fx + gx + (rnd(j, 1) - 0.5) * 18, y = fy + gy + (rnd(j, 2) - 0.5) * 16;
    if (Math.hypot(x - fx, y - fy) > r - 6 + rnd(j, 3) * 14) continue;
    if (terrain.look === 'alpine' && rnd(j, 6) < 0.4) continue;
    trees.push({ x, y, size: 13 + rnd(j, 4) * 7 });
  }
});
let valid = 0, overlaps = 0, closest = null;
for (let x = -terrain.buildRadius; x <= terrain.buildRadius; x += 8) for (let y = -terrain.buildRadius; y <= terrain.buildRadius; y += 8) {
  if (!inspectSite(state, 'farm', x, y).site) continue;
  valid++;
  const tree = trees.map(t => ({ ...t, dist: Math.hypot(x - t.x, y - t.y) })).sort((a, b) => a.dist - b.dist)[0];
  if (tree && tree.dist < terrain.footprint + tree.size) {
    overlaps++;
    if (!closest || tree.dist < closest.tree.dist) closest = { x, y, tree };
  }
}
console.log(JSON.stringify({ valid, overlaps, closest }));
