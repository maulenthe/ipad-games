// One fixed tick of the simulation. No DOM, no Math.random.
import { CONFIG } from '../config.js';
import { random } from '../engine/rng.js';
import { sample } from './route.js';
import { cargoMax, damageOf, emit, openDepot, openTower, rangeOf, station, stockMax } from './state.js';
import { planWave, startWave } from './waves.js';

const DT = 1 / CONFIG.tickRate;
const P = { x: 0, y: 0, a: 0 };

/** Roads as smooth paths (Catmull-Rom through the points in config). */
export const ROADS = Object.fromEntries(Object.entries(CONFIG.roads).map(([id, pts]) => {
  const xs = [], ys = [], at = []; let len = 0;
  const g = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i + 1 < pts.length; i++) for (let k = i ? 1 : 0; k <= 10; k++) {
    const t = k / 10, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
    const f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
    const x = f(0), y = f(1), n = xs.length;
    if (n) len += Math.hypot(x - xs[n - 1], y - ys[n - 1]);
    xs.push(x); ys.push(y); at.push(len);
  }
  return [id, { xs, ys, at, len, stop: [0, len] }];
}));

export function step(s) {
  if (s.phase !== 'play') return;
  s.t += DT;
  schedule(s);
  for (const l of s.lines) for (const t of l.trains) moveTrain(s, l, t);
  moveEnemies(s);
  for (const t of s.towers) fire(s, t);
  land(s);
  if (s.gate <= 0) { s.gate = 0; s.phase = 'lost'; s.stats.why = whyLost(s); return; }
  if (s.wave >= CONFIG.waves.count && !s.spawns.length && !s.enemies.length) { s.phase = 'won'; return; }
  if (s.t >= s.rewardAt && s.wave < CONFIG.waves.count) offerReward(s);
}

function schedule(s) {
  const T = CONFIG.towers, W = CONFIG.waves;
  if (s.wave === 0 && s.towers.length === 1 && s.t >= T.second) emitTower(s, openTower(s, T.first[1], 'bolt'));
  if (s.wave === 0 && !s.stats.scouts && s.t >= 1.5) { // three scouts at once: the first tower shows what it does
    s.stats.scouts = true;
    for (let i = 0; i < W.scouts; i++) s.enemies.push(enemy(s, 'nw', 'runner', 0.75, ROADS.nw.len * 0.2 - i * 22));
  }
  CONFIG.depots.forEach((d, i) => {
    if (d.at > 0 && s.t >= d.at && s.depots.length === i) { openDepot(s, i); emit(s, 'depot', d.x, d.y, d.ware); s.siteAt = s.t; }
  });
  if (s.t >= s.siteAt) { s.siteAt += T.every; nextSite(s); }
  if (s.wave < W.count && s.t >= s.waveAt) {
    startWave(s);
    s.wave++; s.waveAt += W.every;
    emit(s, 'wave', 0, 0, s.wave);
    s.plan = s.wave < W.count ? planWave(s, s.wave + 1) : null;
  }
  while (s.spawns.length && s.spawns[0].t <= s.t) {
    const p = s.spawns.shift();
    if (s.enemies.length < CONFIG.maxEnemies) s.enemies.push(enemy(s, p.road, p.kind, p.hp, 0));
  }
}
const emitTower = (s, t) => emit(s, 'tower', t.x, t.y, t.ware);

function enemy(s, road, kind, hp, d) {
  const max = CONFIG.enemies[kind].hp * hp;
  return { id: s.nextId++, road, kind, d, hp: max, max, off: (random(s) - 0.5) * 18 };
}

/** A new tower opens where the defence is thinnest; ties are decided by the seed. */
function nextSite(s) {
  const load = {};
  for (const r of Object.keys(CONFIG.roads)) load[r] = 0;
  for (const t of s.towers) for (const r of CONFIG.sites[t.site].roads) load[r]++;
  let best = -1, score = Infinity;
  CONFIG.sites.forEach((site, i) => {
    if (s.towers.some((t) => t.site === i)) return;
    const v = site.roads.reduce((a, r) => a + load[r], 0) / site.roads.length + random(s) * 0.9;
    if (v < score) { score = v; best = i; }
  });
  if (best < 0) return;
  const shells = s.towers.filter((t) => t.ware === 'shell').length;
  // Once the second depot stands, most new towers want its ware.
  const ware = s.depots.length > 1 && (shells < 2 || random(s) < 0.7) ? 'shell' : 'bolt';
  emitTower(s, openTower(s, best, ware));
}

function moveTrain(s, l, t) {
  if (t.wait > 0) { t.wait -= DT; if (t.wait > 0) return; }
  const stops = l._path.stop, from = t.pos;
  if (t.pos >= l._path.len - 0.01) t.dir = -1;
  if (t.pos <= 0.01) { t.dir = 1; if (t.stop !== 0) { arrive(s, l, t, 0); return; } }
  t.pos = Math.max(0, Math.min(l._path.len, t.pos + t.dir * CONFIG.train.speed * DT));
  for (let i = 0; i < stops.length; i++) {
    if (i === t.stop) continue;
    if ((from < stops[i] && t.pos >= stops[i]) || (from > stops[i] && t.pos <= stops[i])) { t.pos = stops[i]; arrive(s, l, t, i); return; }
  }
}

function arrive(s, l, t, i) {
  t.stop = i;
  const at = station(s, l.stops[i]);
  if (i === 0) { t.cargo = cargoMax(t); t.wait = CONFIG.train.load; emit(s, 'load', at.x, at.y, at.ware); return; }
  const give = Math.min(t.cargo, Math.ceil(stockMax(at) - at.stock));
  t.wait = 0;
  if (give > 0) {
    if (at.stock <= 0) emit(s, 'wake', at.x, at.y, at.ware);
    at.stock = Math.min(stockMax(at), at.stock + give); t.cargo -= give; t.wait = CONFIG.train.dwell;
    emit(s, 'give', at.x, at.y, at.ware, give);
  }
}

function moveEnemies(s) {
  for (let i = s.enemies.length - 1; i >= 0; i--) {
    const e = s.enemies[i], c = CONFIG.enemies[e.kind];
    e.d += c.speed * DT;
    if (e.d < ROADS[e.road].len) continue;
    s.enemies.splice(i, 1);
    s.gate -= c.hurt;
    s.stats.leak[e.road] = (s.stats.leak[e.road] || 0) + c.hurt;
    emit(s, 'hurt', CONFIG.gate.x, CONFIG.gate.y, e.road);
  }
}

/** Position of an enemy (each keeps its own place across the road). */
export function enemyAt(e, d, out) {
  sample(ROADS[e.road], d, out);
  out.x -= Math.sin(out.a) * e.off; out.y += Math.cos(out.a) * e.off;
  return out;
}

function fire(s, t) {
  if (t.cool > 0) { t.cool -= DT; return; }
  if (t.stock < 1) return;
  const range = rangeOf(t), c = CONFIG.towers[t.ware];
  let best = null, left = Infinity, bx = 0, by = 0;
  for (const e of s.enemies) {
    const rest = ROADS[e.road].len - e.d;
    if (rest >= left || e.d < 0) continue;
    enemyAt(e, e.d, P);
    if ((P.x - t.x) ** 2 + (P.y - t.y) ** 2 > range * range) continue;
    best = e; left = rest; bx = P.x; by = P.y;
  }
  if (!best) return;
  t.stock--; t.cool = 1 / c.rate;
  t.aim = Math.atan2(by - t.y, bx - t.x);
  if (t.ware === 'bolt') { emit(s, 'bolt', t.x, t.y, bx, by); hit(s, best, damageOf(t)); return; }
  enemyAt(best, best.d + CONFIG.enemies[best.kind].speed * c.flight, P);
  s.shells.push({ x: P.x, y: P.y, fx: t.x, fy: t.y, at: s.t + c.flight, dmg: damageOf(t) });
  emit(s, 'shell', t.x, t.y, P.x, P.y);
}

function hit(s, e, dmg) {
  e.hp -= Math.max(1, dmg - (CONFIG.enemies[e.kind].armor || 0));
  if (e.hp > 0) return;
  const i = s.enemies.indexOf(e);
  if (i < 0) return;
  s.enemies.splice(i, 1); s.stats.kills++;
  enemyAt(e, e.d, P);
  emit(s, 'dead', P.x, P.y, e.kind);
}

function land(s) {
  const r = CONFIG.towers.shell.splash;
  for (let i = s.shells.length - 1; i >= 0; i--) {
    const b = s.shells[i];
    if (b.at > s.t) continue;
    s.shells.splice(i, 1);
    emit(s, 'boom', b.x, b.y, r);
    for (let k = s.enemies.length - 1; k >= 0; k--) {
      const e = s.enemies[k];
      enemyAt(e, e.d, P);
      if ((P.x - b.x) ** 2 + (P.y - b.y) ** 2 <= r * r) hit(s, e, b.dmg);
    }
  }
}

function offerReward(s) {
  const all = [];
  for (const k of CONFIG.reward.kinds) if (k !== 'line' || s.freeLines + s.lines.length < CONFIG.line.max) all.push(k);
  const a = all.splice(Math.floor(random(s) * all.length), 1)[0];
  const b = all[Math.floor(random(s) * all.length)];
  s.offer = [a, b]; s.rewardAt += CONFIG.reward.every; s.phase = 'reward';
}

/** Where the gate was broken and how many towers there were silent: the end screen names the reason. */
function whyLost(s) {
  const road = Object.entries(s.stats.leak).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'nw';
  const there = s.towers.filter((t) => CONFIG.sites[t.site].roads.includes(road));
  return { road, towers: there.length, silent: there.filter((t) => t.stock < 1).length };
}
