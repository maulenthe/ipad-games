// One fixed tick of the simulation. No DOM, no Math.random.
import { CONFIG } from '../config.js';
import { random } from '../engine/rng.js';
import { ROADS, best, coverage } from './ground.js';
import { sample } from './route.js';
import { cargoMax, damageOf, emit, goodsShare, hpMax, openDepot, rangeOf, rateOf, station, stockMax } from './state.js';
import { planWave, startWave } from './waves.js';

const DT = 1 / CONFIG.tickRate;
const P = { x: 0, y: 0, a: 0 };

export function step(s) {
  if (s.phase !== 'play') return;
  s.t += DT;
  schedule(s);
  for (const y of s.yards) if (!y.down && y.stock < CONFIG.yard.stock && (y.grow += DT) >= CONFIG.yards[y.kind].every) { y.grow = 0; y.stock++; }
  for (const l of s.lines) for (const t of l.trains) moveTrain(s, l, t);
  moveEnemies(s);
  for (const t of s.towers) fire(s, t);
  land(s);
  if (s.gate <= 0) { s.gate = 0; s.phase = 'lost'; s.stats.why = whyLost(s); return; }
  if (s.spawns.length || s.enemies.length) return;
  if (s.wave >= CONFIG.waves.count) s.phase = 'won';
  else if (s.wave >= (s.chosen + 1) * CONFIG.special.every) offerSpecial(s); // the valley is quiet after every fifth attack
}

function schedule(s) {
  const W = CONFIG.waves;
  if (!s.stats.scouts && s.t >= 1.5) { // three scouts at once: the first tower shows what it does
    s.stats.scouts = true;
    const road = s.plan.groups[0].road, t = s.towers[0], c = t ? rangeOf(t) : 0;
    let d = 0; // they start just before its range
    if (t) while (d < ROADS[road].len && Math.hypot(sample(ROADS[road], d, P).x - t.x, P.y - t.y) > c) d += 6;
    for (let i = 0; i < W.scouts; i++) s.enemies.push(enemy(s, road, 'runner', 0.75, Math.max(60, d - 40 - i * 22)));
  }
  if (s.t >= CONFIG.shellAt && !s.depots.some((d) => d.id === 'd1')) { openDepot(s, 'd1'); s.freeLines++; } // the second ware brings its own line
  if (s.wave < W.count && s.t >= s.waveAt) {
    // The special choice belongs to the pause: a slow fifth attack holds the next one back for a moment.
    if (s.wave >= (s.chosen + 1) * CONFIG.special.every && s.t < s.waveAt + 15) return;
    startWave(s);
    if (s.wave) { // the town pays for the last attack; the game remembers where its gold came from
      s.gold += W.pay; emit(s, 'gold', CONFIG.gate.x, CONFIG.gate.y, W.pay);
      s.stats.last = { n: s.wave, foes: s.stats.round.foes, trains: s.stats.round.trains, town: W.pay };
    }
    s.stats.round = { foes: 0, trains: 0 }; s.stats.now = {};
    s.wave++; s.waveAt = s.t + W.every;
    emit(s, 'wave', 0, 0, s.wave);
    s.plan = s.wave < W.count ? planWave(s, s.wave + 1, secondRoad(s)) : null;
  }
  while (s.spawns.length && s.spawns[0].t <= s.t) {
    const p = s.spawns.shift();
    if (s.enemies.length < CONFIG.maxEnemies) s.enemies.push(enemy(s, p.road, p.kind, p.hp, 0));
  }
}

/** The first game: the second attack comes where the second tower stands, if that is another road than the first. */
function secondRoad(s) {
  const t = s.easy && s.wave === 1 && s.towers[1], road = t && best(coverage(t.x, t.y, rangeOf(t)));
  return road && road !== s.plan.groups[0].road ? road : undefined;
}

function enemy(s, road, kind, hp, d) {
  const max = CONFIG.enemies[kind].hp * hp;
  return place({ id: s.nextId++, road, kind, d, hp: max, max, off: (random(s) - 0.5) * 18 });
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

/** The one rule of the economy: every stop owns the same share of the train. Towers get goods, yards fill the rest with gold. */
function arrive(s, l, t, i) {
  t.stop = i;
  const at = station(s, l.stops[i]), cap = cargoMax(t), share = goodsShare(l.stops);
  if (i === 0) {
    if (t.gold > 0) { s.gold += t.gold; s.stats.earned += t.gold; s.stats.round.trains += t.gold; emit(s, 'gold', at.x, at.y, t.gold); t.gold = 0; t.sacks = 0; }
    t.cargo = Math.round(cap * share); t.wait = CONFIG.train.load;
    if (t.cargo) emit(s, 'load', at.x, at.y, at.ware);
    return;
  }
  t.wait = 0;
  if (at.hp < hpMax(at)) { // the train brings repair: a burnt yard works again, a broken tower stands again
    if (at.down) { t.wait = CONFIG.train.dwell * 2; emit(s, 'mend', at.x, at.y); }
    at.hp = hpMax(at); at.down = false;
  }
  if (at.kind) {
    const take = Math.min(at.stock, Math.floor(cap - Math.round(cap * share) - t.sacks));
    if (take > 0) { at.stock -= take; t.sacks += take; t.gold += take * CONFIG.yards[at.kind].value; t.wait += CONFIG.train.dwell; emit(s, 'take', at.x, at.y, at.kind, take); }
    return;
  }
  const give = Math.min(t.cargo, Math.ceil(stockMax(at) - at.stock));
  if (give > 0) {
    if (at.stock <= 0) emit(s, 'wake', at.x, at.y, at.ware);
    at.stock = Math.min(stockMax(at), at.stock + give); t.cargo -= give; t.wait += CONFIG.train.dwell;
    emit(s, 'give', at.x, at.y, at.ware, give);
  }
}

/** Speed of an enemy where it stands now: the flooded road slows everybody. */
export function speedOf(s, e) {
  const m = CONFIG.marsh, v = CONFIG.enemies[e.kind].speed;
  return s.valley.marsh && e.road === m.road && ((e._x - m.x) / m.rx) ** 2 + ((e._y - m.y) / (m.ry + 14)) ** 2 < 1 ? v * m.slow : v;
}

/** Position of an enemy (each keeps its own place across the road). */
export function enemyAt(e, d, out) {
  sample(ROADS[e.road], d, out);
  out.x -= Math.sin(out.a) * e.off; out.y += Math.cos(out.a) * e.off;
  return out;
}
function place(e) { enemyAt(e, e.d, P); e._x = P.x; e._y = P.y; return e; }

function moveEnemies(s) {
  const r2 = CONFIG.reach ** 2;
  for (let i = s.enemies.length - 1; i >= 0; i--) {
    const e = s.enemies[i], c = CONFIG.enemies[e.kind];
    if (e._x === undefined) place(e); // just loaded
    e.d += speedOf(s, e) * DT;
    if (e.d >= ROADS[e.road].len) {
      s.enemies.splice(i, 1);
      s.gate -= c.hurt;
      if (s.guide) s.gate = Math.max(CONFIG.guide.gate, s.gate); // the intro cannot be lost
      s.stats.leak[e.road] = (s.stats.leak[e.road] || 0) + c.hurt;
      if (!s.stats.now[e.road]) s.stats.breach = { ...whyAt(s, e.road), wave: s.wave, id: s.nextId++ }; // the first one through on this road: say where and why
      s.stats.now[e.road] = (s.stats.now[e.road] || 0) + c.hurt;
      emit(s, 'hurt', CONFIG.gate.x, CONFIG.gate.y, e.road);
      continue;
    }
    place(e);
    for (const t of s.towers) if ((t.x - e._x) ** 2 + (t.y - e._y) ** 2 < r2) bite(s, t, c.bite * DT);
    for (const y of s.yards) if ((y.x - e._x) ** 2 + (y.y - e._y) ** 2 < r2) bite(s, y, c.bite * DT);
  }
}

function bite(s, x, dmg) {
  if (x.down) return;
  x.hp -= dmg;
  if (x.hp > 0) return;
  x.hp = 0; x.down = true; x.stock = 0;
  s.stats[x.kind ? 'raids' : 'broken']++;
  emit(s, 'broken', x.x, x.y, x.id);
}

function fire(s, t) {
  if (t.cool > 0) { t.cool -= DT; return; }
  if (t.stock < 1 || t.down) return;
  const range = rangeOf(t), c = CONFIG.towers[t.ware];
  let first = null, left = Infinity;
  for (const e of s.enemies) {
    const rest = ROADS[e.road].len - e.d;
    if (rest >= left || e.d < 0 || (e._x - t.x) ** 2 + (e._y - t.y) ** 2 > range * range) continue;
    first = e; left = rest;
  }
  if (!first) return;
  const bx = first._x, by = first._y;
  t.stock--; t.cool = 1 / rateOf(t);
  t.aim = Math.atan2(by - t.y, bx - t.x);
  if (t.ware === 'bolt') { emit(s, 'bolt', t.x, t.y, bx, by); hit(s, first, damageOf(t)); return; }
  enemyAt(first, first.d + speedOf(s, first) * c.flight, P);
  s.shells.push({ x: P.x, y: P.y, fx: t.x, fy: t.y, at: s.t + c.flight, dmg: damageOf(t) });
  emit(s, 'shell', t.x, t.y, P.x, P.y);
}

function hit(s, e, dmg) {
  const c = CONFIG.enemies[e.kind];
  e.hp -= Math.max(1, dmg - (c.armor || 0));
  if (e.hp > 0) return;
  const i = s.enemies.indexOf(e);
  if (i < 0) return;
  s.enemies.splice(i, 1); s.stats.kills++; s.gold += c.gold; s.stats.round.foes += c.gold;
  emit(s, 'dead', e._x, e._y, e.kind);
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
      if ((e._x - b.x) ** 2 + (e._y - b.y) ** 2 <= r * r) hit(s, e, b.dmg);
    }
  }
}

function offerSpecial(s) {
  s.chosen++;
  const all = CONFIG.special.kinds.filter((k) => !s.valley[k]);
  if (all.length < 2) return;
  const a = all.splice(Math.floor(random(s) * all.length), 1)[0], b = all[Math.floor(random(s) * all.length)];
  s.offer = [a, b]; s.phase = 'reward';
}

/** Where the gate was broken and what the towers there lacked: the end screen names the reason. */
const whyLost = (s) => whyAt(s, Object.entries(s.stats.leak).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'nw');
/** The towers that watch this road right now: how many, how many are empty, how many burn. */
function whyAt(s, road) {
  const there = s.towers.filter((t) => coverage(t.x, t.y, rangeOf(t))[road] > 60);
  return { road, towers: there.length, silent: there.filter((t) => t.stock < 1 && !t.down).length, down: there.filter((t) => t.down).length };
}
