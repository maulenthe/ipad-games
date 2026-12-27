// Attacks. The next one is planned as soon as the last one starts, so the player always knows the side.
import { CONFIG } from '../config.js';
import { randInt, pick, random } from '../engine/rng.js';

const ALL = Object.keys(CONFIG.roads);

/** `road` fixes the side of the first attack: it comes where the first tower stands. */
export function planWave(s, n, road) {
  const w = CONFIG.waves;
  const nRoads = n >= w.count ? 4 : n >= 14 ? 3 : n >= 7 ? 2 : 1;
  const last = s.plan ? s.plan.groups[0].road : null;
  const roads = [];
  if (road) roads.push(road);
  while (roads.length < nRoads) {
    const r = pick(s, ALL);
    if (roads.includes(r) || (r === last && roads.length === 0)) continue;
    roads.push(r);
  }
  const total = Math.round(w.startCount + n * w.countGrow);
  const groups = roads.map((road, i) => {
    // The first road carries the main blow, the others a smaller one.
    const share = nRoads === 1 ? 1 : i === 0 ? w.main : w.side;
    const g = { road, runner: Math.max(2, Math.round(total * share)), swarm: 0, brute: 0 };
    if (n >= 4) g.brute = Math.floor((n - 1) / (i === 0 ? 3 : 5));
    if (n >= 10) { g.swarm = Math.round(g.runner * 1.1); g.runner = Math.round(g.runner * 0.55); }
    return g;
  });
  return { n, groups, hp: toughness(n) * (s.easy && n <= CONFIG.guide.ease.until ? CONFIG.guide.ease.hp : 1) };
}

/** How much more life the enemies of attack n have than those of the first one. */
export const toughness = (n) => 1 + (n - 1) * CONFIG.waves.hpGrow + Math.max(0, n - 6) ** 2 * CONFIG.waves.hpLate;

export const groupSize = (g) => g.runner + g.swarm + g.brute;

/** Puts the planned attack into the spawn list: small loose packs with gaps. */
export function startWave(s) {
  const p = s.plan, hp = p.hp;
  for (const g of p.groups) {
    let t = s.t + random(s) * 1.5;
    const list = [];
    for (let i = 0; i < g.runner; i++) list.push('runner');
    for (let i = 0; i < g.swarm; i++) list.push('swarm');
    for (let i = 0; i < g.brute; i++) list.splice(randInt(s, 1, list.length), 0, 'brute');
    for (const kind of list) {
      s.spawns.push({ t, road: g.road, kind, hp });
      t += kind === 'swarm' ? 0.28 : kind === 'brute' ? 1.6 : 0.75;
    }
  }
  s.spawns.sort((a, b) => a.t - b.t);
}
