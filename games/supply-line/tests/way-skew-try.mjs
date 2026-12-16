// Lead 16.12. (v0.360.4): skew ways at the HQ and way-way crossings, old rule (any foreign tile blocks a knee) vs new (fewest tiles).
// node games/supply-line/tests/way-skew-try.mjs
import { playBot, SOLID } from './helpers.js';
import { BRIDGE_P } from './bots-polar.js';
import { ACID_S } from './bots-salz.js';
import { def } from '../src/sim/network.js';
import { getMap, riverOn } from '../src/sim/map.js';
import { wayLine, HARD } from '../src/waypath.js';
const cases = [['kohlental', SOLID, 9], ['salzkueste', ACID_S, 10], ['polarnacht', BRIDGE_P, 13]];
const segX = (p, q) => { // proper crossings between two polylines (shared end points do not count)
  let n = 0;
  for (let i = 0; i < p.length - 2; i += 2) for (let j = 0; j < q.length - 2; j += 2) {
    const [x1, y1, x2, y2, x3, y3, x4, y4] = [p[i], p[i + 1], p[i + 2], p[i + 3], q[j], q[j + 1], q[j + 2], q[j + 3]];
    const d = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3); if (Math.abs(d) < 1e-9) continue;
    const t = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / d, u = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / d;
    if (t > 0.02 && t < 0.98 && u > 0.02 && u < 0.98) n++;
  }
  return n;
};
for (const [mapId, bot, wave] of cases) {
  const s = playBot(bot, { untilWave: wave, mapId, rules: 'campaign', spend: true });
  const map = getMap(s.mapId); const cols = map.cols, rows = map.rows;
  const own = new Int32Array(cols * rows); const byId = new Map();
  for (const b of s.buildings) { byId.set(b.id, b); const z = def(b.type).size; for (let r = b.row; r < b.row + z; r++) for (let c = b.col; c < b.col + z; c++) own[r * cols + c] = b.id + 1; }
  const wet = riverOn(map, s);
  const res = {};
  for (const mode of ['old', 'new']) {
    const lines = []; let skewHQ = 0, skew = 0, hqWays = 0;
    for (const key in s.ways ?? {}) {
      const [ia, ib] = key.split('-').map(Number); const a = byId.get(ia), b = byId.get(ib); if (!a || !b) continue;
      const sa = def(a.type).size, sb = def(b.type).size;
      const ax = a.col + sa / 2, ay = a.row + sa / 2, bx = b.col + sb / 2, by = b.row + sb / 2;
      const hub = (t) => t === 'hq' || t === 'depot';
      const link = !!(def(a.type).depot && def(b.type).depot);
      const blocked = (c, r) => c < 0 || r < 0 || c >= cols || r >= rows || (wet && map.wetAt(c, r)) ? HARD
        : (own[r * cols + c] !== 0 && own[r * cols + c] !== ia + 1 && own[r * cols + c] !== ib + 1) ? (mode === 'old' ? HARD : 1) : 0;
      const pts = wayLine(ax, ay, bx, by, link, hub(a.type) === hub(b.type) ? ia < ib : hub(a.type), blocked, s.ways[key]);
      lines.push(pts);
      const dx = Math.abs(bx - ax), dy = Math.abs(by - ay);
      const sk = pts.length === 4 && dx > 1e-6 && dy > 1e-6 && Math.abs(dx - dy) > 1e-6;
      if (sk) skew++;
      if (a.type === 'hq' || b.type === 'hq') { hqWays++; if (sk) skewHQ++; }
    }
    let x = 0; for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) x += segX(lines[i], lines[j]);
    res[mode] = { ways: lines.length, skew, hqWays, skewHQ, crossings: x };
  }
  console.log(mapId, JSON.stringify(res));
}
