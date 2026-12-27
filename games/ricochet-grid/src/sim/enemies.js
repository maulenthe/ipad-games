// Enemies: the announced arrival, how each kind hunts the core, bosses, bolts, damage and death.
import { CONFIG } from '../config.js';
import { random } from '../engine/rng.js';
import { emit } from './events.js';
import { hpFactor, waveDef } from './waves.js';
import { hitCore } from './core.js';

const T = CONFIG.tickRate, DT = 1 / T, C = CONFIG.core;
const { w: W, h: H, top: TOP } = CONFIG.field; // TOP = the band of the numbers: nothing of the enemies is ever above it
const TAU = Math.PI * 2, M = CONFIG.mark;
const KB = Math.round(C.shoveTime * T); // ticks a thrown enemy flies
const ticks = (s) => Math.round(s * T);

/** Size of the sign of an arrival when its ring has closed (it starts `M.ring` times as wide). */
export const markRadius = (type, n) => CONFIG.enemies[type].r + (n > 1 ? 14 : 4);

/**
 * A sign on the field: `n` enemies of `type` arrive here in a moment – inside the field or at the frame, never on top
 * of the core and never in the band of the numbers (the whole sign stands below it).
 */
export function announce(state, type, n = 1, time = M.time) {
  const rt = state.rt, me = rt.me, boss = CONFIG.enemies[type].boss, I = rt.inset + 24;
  const mark = rt.marks.find(o => !o.alive);
  if (!mark) return null;
  const top = Math.max(I, TOP + markRadius(type, n) * M.ring);
  const near = state.intro && state.wave === 1 ? CONFIG.guide.ease.near : Infinity; // the first enemies come where the runner's lines cross
  let bx = 0, by = 0, far = -1;
  for (let i = 0; i < 6; i++) { // the first spot that is clear of the core; else the farthest one tried
    let x = I + random(state) * (W - 2 * I), y = top + random(state) * (H - I - top);
    if (boss || random(state) < M.edge) { const s = Math.floor(random(state) * 4); if (s === 0) y = top; else if (s === 1) x = W - I; else if (s === 2) y = H - I; else x = I; }
    let d = Math.hypot(x - me.x, y - me.y);
    if (d > near) { x = me.x + (x - me.x) * near / d; y = Math.max(top, me.y + (y - me.y) * near / d); d = Math.hypot(x - me.x, y - me.y); }
    if (d > far) { far = d; bx = x; by = y; }
    if (d > M.clear * (boss ? 1.5 : 1)) break;
  }
  mark.alive = true; mark.x = bx; mark.y = by; mark.type = type; mark.n = n; mark.born = rt.waveTick; mark.at = rt.waveTick + ticks(time);
  return mark;
}

/** Signs whose time has come turn into enemies. */
export function arrive(state) {
  const rt = state.rt;
  for (const m of rt.marks) {
    if (!m.alive || m.at > rt.waveTick) continue;
    m.alive = false;
    pack(state, m.type, m.x, m.y, m.n);
  }
}

/** `n` enemies on a small ring around (x, y). */
function pack(state, type, x, y, n) {
  const R = n > 1 ? CONFIG.enemies[type].r + n * 3 : 0;
  for (let k = 0; k < n; k++) { const a = (k / n) * TAU; if (!spawnAt(state, type, x + Math.cos(a) * R, y + Math.sin(a) * R)) return; }
}

/** Puts one enemy of `type` on the field. Returns it, or null when the pool is full. */
export function spawnAt(state, type, x, y) {
  const rt = state.rt;
  let i = 0;
  while (i < rt.enemies.length && rt.enemies[i].alive) i++;
  if (i === rt.enemies.length) return null;
  const def = CONFIG.enemies[type], e = rt.enemies[i], row = waveDef(state.wave, state.danger);
  const grow = hpFactor(state.wave, state.danger) * (row.hp || 1);
  e.alive = true; e.type = type; e.r = def.r;
  e.x = e.px = Math.min(W - 6, Math.max(6, x)); e.y = e.py = Math.min(H - 6, Math.max(TOP + def.r, y));
  const d = Math.hypot(rt.me.x - e.x, rt.me.y - e.y) || 1;
  e.dx = (rt.me.x - e.x) / d; e.dy = (rt.me.y - e.y) / d;
  e.maxHp = e.hp = Math.ceil(def.hp * (def.boss ? 1 + (grow - 1) * CONFIG.bossGrowth : grow));
  if (def.boss && state.endless) e.maxHp = e.hp = Math.ceil(def.hp * (1 + 0.2 * (state.wave - CONFIG.waves)));
  e.speed = def.speed * (1 + CONFIG.speedGrowth * (state.wave - 1)) * (state.danger >= 3 ? 1 + CONFIG.danger.speed : 1) * (def.boss ? 1 : 1 + CONFIG.mixed * (random(state) - 0.5));
  e.flash = -CONFIG.burnFlash;
  e.burnt = e.slowUntil = e.mode = e.kb = 0;
  e.spin = random(state) * TAU;
  // First bolt after most of a pause; a charger may charge at once; the Rammbock waits with its lane shown.
  e.timer = def.every ? ticks(def.every * (0.6 + 0.4 * random(state))) : def.wait ? ticks(def.wait) : 0;
  e.call = def.callEvery ? ticks(def.callEvery) : 0;
  e.hitAt.fill(-9999);
  rt.alive++;
  if (i >= rt.top) rt.top = i + 1;
  return e;
}

function dropLight(state, e) {
  const def = CONFIG.enemies[e.type], rt = state.rt;
  const chance = def.bonus || def.boss ? 1 : def.lightChance * rt.dropScale;
  if (chance < 1 && random(state) >= chance) return;
  let i = 0;
  while (i < rt.shards.length && rt.shards[i].alive) i++;
  if (i === rt.shards.length) { rt.shards[0].val += def.light; return; } // pool full: the light is not lost
  const s = rt.shards[i];
  s.alive = true; s.x = s.px = e.x; s.y = s.py = e.y; s.val = def.light; s.born = rt.waveTick; s.pull = 0;
  if (i >= rt.shardTop) rt.shardTop = i + 1;
}

/**
 * Damage to one enemy. `ang` = direction the blow travels (splinters, push), `knock` = px it is pushed,
 * `burn` = quiet damage over time (no hit spark). Returns the life it really took (never more than the enemy had).
 */
export function hurt(state, e, dmg, ang, knock = 0, burn = false) {
  const def = CONFIG.enemies[e.type], rt = state.rt, took = Math.min(dmg, e.hp);
  // A heavy blow (a large share of the life of a tough kind): the picture and the sound give it weight.
  if (!burn && def.hp >= CONFIG.feel.hp && dmg >= e.maxHp * CONFIG.feel.share) emit('big', e.x, e.y, dmg, def.boss ? 1 : 0);
  e.hp -= dmg;
  if (!burn) e.flash = 4;
  else if (e.flash <= -CONFIG.burnFlash) e.flash = 2;
  if (e.hp > 0) {
    if (!burn) emit('hit', e.x, e.y, ang, 0);
    if (knock && !def.boss && e.mode === 0) { const k = knock * Math.min(1, 16 / e.r); e.x += Math.cos(ang) * k; e.y += Math.sin(ang) * k; }
    // Gegen-Kern: with every quarter of its life lost the frame closes in by one step.
    if (def.stages && e.mode < def.stages && e.hp <= e.maxHp * (1 - (e.mode + 1) / (def.stages + 1))) {
      e.mode++;
      rt.inset = e.mode * CONFIG.shrink;
      emit('shrink', e.x, e.y, e.mode, rt.inset);
    }
    return took;
  }
  e.alive = false;
  rt.alive--;
  state.stats.kills++;
  if (def.boss && state.last) state.last.down++;
  dropLight(state, e);
  emit(def.boss ? 'bossDown' : 'kill', e.x, e.y, ang, e.r);
  if (def.split) { // two halves run on, side by side
    const nx = -e.dy * def.splitGap, ny = e.dx * def.splitGap;
    spawnAt(state, def.split, e.x + nx, e.y + ny);
    spawnAt(state, def.split, e.x - nx, e.y - ny);
  }
  // The last boss falls: the wave is won at once – from this tick on nothing can hurt the core.
  if (def.boss && !rt.enemies.some(o => o.alive && CONFIG.enemies[o.type].boss) && !rt.marks.some(o => o.alive && CONFIG.enemies[o.type].boss)) rt.endTick = rt.waveTick;
  return took;
}

function bolt(state, e, ang, dmg) {
  const b = state.rt.bolts.find(o => !o.alive), v = CONFIG.bolt.speed;
  if (!b) return;
  b.alive = true; b.type = e.type; b.dmg = dmg; b.life = CONFIG.bolt.life;
  b.x = b.px = e.x + Math.cos(ang) * e.r; b.y = b.py = e.y + Math.sin(ang) * e.r;
  b.vx = Math.cos(ang) * v; b.vy = Math.sin(ang) * v;
}
function boltRing(state, e, def) {
  const a0 = random(state) * TAU;
  for (let k = 0; k < def.ring; k++) bolt(state, e, a0 + (k / def.ring) * TAU, def.bolt);
}

export function moveBolts(state) {
  const { bolts, me } = state.rt, reach = CONFIG.bolt.r + C.hitR;
  for (const b of bolts) {
    if (!b.alive) continue;
    b.px = b.x; b.py = b.y;
    b.x += b.vx * DT; b.y += b.vy * DT; b.life -= DT;
    if (b.life <= 0 || b.x < 0 || b.y < TOP || b.x > W || b.y > H) { b.alive = false; continue; }
    const dx = b.x - me.x, dy = b.y - me.y;
    if (dx * dx + dy * dy < reach * reach && hitCore(state, b.dmg, b.type, b.x, b.y, true)) b.alive = false;
  }
}

// How each kind moves. `v` = way it can walk this tick, `d` = distance to the core; e.dx/e.dy point where it looks.
const AI = {
  hunt(state, e, def, v) {
    e.x += e.dx * v; e.y += e.dy * v;
    if (def.ring && --e.timer <= 0) { e.timer = ticks(def.every); boltRing(state, e, def); }
  },
  /** Charger: 0 walks · 1 stands and shows its lane (locked: step aside) · 2 dashes · 3 rests. */
  charge(state, e, def, v, d) {
    if (e.timer > 0) e.timer--;
    if (e.mode === 0) {
      e.x += e.dx * v; e.y += e.dy * v;
      if (d < def.from) { e.mode = 1; e.timer = ticks(def.aim); emit('aim', e.x, e.y, 0, 0); }
    } else if (e.mode === 1) { if (!e.timer) { e.mode = 2; e.timer = ticks(def.dashTime); emit('dash', e.x, e.y, Math.atan2(e.dy, e.dx), 0); } }
    else if (e.mode === 2) { e.x += e.dx * def.dash * DT; e.y += e.dy * def.dash * DT; if (!e.timer) { e.mode = 3; e.timer = ticks(def.rest); } }
    else if (!e.timer) e.mode = 0;
  },
  /** Werfer: keeps its distance, circles, throws one slow bolt. It swells before it throws (render.js reads e.timer). */
  shoot(state, e, def, v, d) {
    const [near, far] = def.keep;
    if (d > far) { e.x += e.dx * v; e.y += e.dy * v; } else if (d < near) { e.x -= e.dx * v; e.y -= e.dy * v; } else {
      const s = e.spin > Math.PI ? 0.5 : -0.5;
      e.x -= e.dy * v * s; e.y += e.dx * v * s;
    }
    if (--e.timer <= 0) { e.timer = ticks(def.every); bolt(state, e, Math.atan2(e.dy, e.dx), def.bolt); emit('throw', e.x, e.y, 0, 0); }
  },
  /** Rammbock: stands with its lane shown (it follows the core, then locks), charges to the far side, calls a swarm. */
  ram(state, e, def) {
    const rt = state.rt;
    if (e.mode === 0) {
      if (--e.timer > 0) return;
      e.mode = 1;
      emit('dash', e.x, e.y, Math.atan2(e.dy, e.dx), 0);
      return;
    }
    e.x += e.dx * def.charge * DT; e.y += e.dy * def.charge * DT;
    const lo = e.r, top = TOP + lo;
    if ((e.x < lo && e.dx < 0) || (e.x > W - lo && e.dx > 0) || (e.y < top && e.dy < 0) || (e.y > H - lo && e.dy > 0)) {
      e.x = Math.min(W - lo, Math.max(lo, e.x)); e.y = Math.min(H - lo, Math.max(top, e.y));
      e.mode = 0; e.timer = ticks(def.wait);
      emit('bossStop', e.x, e.y, Math.atan2(H / 2 - e.y, W / 2 - e.x), 0);
      if (e.hp < e.maxHp / 2) boltRing(state, e, def);
      if (rt.alive < CONFIG.pool.enemies / 2) pack(state, def.call, e.x, e.y, def.callCount);
    }
  },
  /** Gegen-Kern: walks at the core, throws a turning spiral, calls help in turns. */
  anticore(state, e, def, v) {
    const rt = state.rt;
    e.x += e.dx * v; e.y += e.dy * v;
    if (--e.timer <= 0) {
      e.timer = ticks(def.every); e.spin += def.spin;
      for (let k = 0; k < def.arms; k++) bolt(state, e, e.spin + (k / def.arms) * TAU, def.bolt);
    }
    if (--e.call <= 0) {
      e.call = ticks(def.callEvery);
      const k = Math.floor(rt.waveTick / e.call) % def.call.length;
      if (rt.alive < CONFIG.pool.enemies / 2) announce(state, def.call[k], def.callCount[k]);
      emit('bossStop', e.x, e.y, 0, 0);
    }
  },
};
/** True while an enemy has fixed its direction (a dash you can step out of). */
const locked = (e, def) => (def.ai === 'charge' && (e.mode === 1 || e.mode === 2)) || (def.ai === 'ram' && (e.mode === 1 || e.timer < ticks(def.lock)));

export function moveEnemies(state) {
  const rt = state.rt, me = rt.me, I = rt.inset;
  const anchor = state.units.find(u => CONFIG.units[u.type].field), field = anchor ? CONFIG.units[anchor.type] : null;
  for (let i = 0; i < rt.top; i++) {
    const e = rt.enemies[i];
    if (!e.alive) continue;
    const def = CONFIG.enemies[e.type];
    e.px = e.x; e.py = e.y;
    if (e.flash > -CONFIG.burnFlash) e.flash--; // below 0 = ticks since the last blink
    const mx = me.x - e.x, my = me.y - e.y, d = Math.hypot(mx, my) || 1;
    if (e.kb > 0) { // thrown back by a hit on the core: fast at first, then slower
      const v = (C.shovePush * 2 * e.kb) / (KB * (KB + 1));
      e.x -= (mx / d) * v; e.y -= (my / d) * v; e.kb--;
      if (def.ai === 'charge') { e.mode = 3; e.timer = ticks(0.5); }
    } else {
      if (!locked(e, def)) { e.dx = mx / d; e.dy = my / d; }
      let keep = e.slowUntil > rt.waveTick ? CONFIG.slowShare : 1;
      if (field && !def.boss) { const ax = e.x - anchor.x, ay = e.y - anchor.y; if (ax * ax + ay * ay < field.field * field.field) keep = Math.min(keep, 1 - field.slow[anchor.tier - 1]); }
      AI[def.ai](state, e, def, e.speed * keep * DT, d);
    }
    const lo = def.boss ? e.r : I + 6, top = Math.max(lo, TOP + e.r);
    if (e.x < lo) e.x = lo; else if (e.x > W - lo) e.x = W - lo;
    if (e.y < top) e.y = top; else if (e.y > H - lo) e.y = H - lo;
    const reach = C.hitR + e.r * 0.85, hx = me.x - e.x, hy = me.y - e.y;
    if (me.safe === 0 && hx * hx + hy * hy < reach * reach) hitCore(state, def.hit, e.type, e.x, e.y);
  }
  // A pack never melts into one point: overlapping enemies push each other apart (each pair every second tick).
  for (let i = rt.waveTick & 1; i < rt.top; i += 2) {
    const a = rt.enemies[i];
    if (!a.alive) continue;
    for (let j = 0; j < rt.top; j++) {
      const b = rt.enemies[j];
      if (j === i || !b.alive) continue;
      const min = (a.r + b.r) * 0.9, dx = b.x - a.x;
      if (dx > min || dx < -min) continue;
      const dy = b.y - a.y, d2 = dx * dx + dy * dy;
      if (d2 >= min * min) continue;
      const d = Math.sqrt(d2) || 1, push = ((min - d) / d) * CONFIG.apart * 0.5, heavy = a.r / (a.r + b.r); // the big one stays
      if (!CONFIG.enemies[a.type].boss) { a.x -= (dx || 0.1) * push * (1 - heavy) * 2; a.y = Math.max(TOP + a.r, a.y - dy * push * (1 - heavy) * 2); }
      if (!CONFIG.enemies[b.type].boss) { b.x += (dx || 0.1) * push * heavy * 2; b.y = Math.max(TOP + b.r, b.y + dy * push * heavy * 2); } // never up into the band
    }
  }
}
