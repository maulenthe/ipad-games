// Enemies: arrival, walking, the boss, damage and death.
import { CONFIG } from '../config.js';
import { random } from '../engine/rng.js';
import { emit } from './events.js';
import { hpFactor, edgePoint, waveDef } from './waves.js';

const DT = 1 / CONFIG.tickRate;
const { w: W, h: H } = CONFIG.field;
const CX = W / 2, CY = H / 2;
const point = { x: 0, y: 0 };
const KB = Math.round(CONFIG.pulse.pushTime * CONFIG.tickRate); // ticks a thrown enemy flies

/** Puts one enemy of `type` on the field. Returns it, or null when the pool is full. */
export function spawnAt(state, type, x, y, edge) {
  const rt = state.rt;
  let i = 0;
  while (i < rt.enemies.length && rt.enemies[i].alive) i++;
  if (i === rt.enemies.length) return null;
  const def = CONFIG.enemies[type];
  const e = rt.enemies[i];
  e.alive = true; e.type = type; e.edge = edge; e.kb = 0;
  e.x = e.px = Math.min(W, Math.max(0, x)); e.y = e.py = Math.min(H, Math.max(0, y));
  const d = Math.hypot(CX - e.x, CY - e.y) || 1;
  e.dx = (CX - e.x) / d; e.dy = (CY - e.y) / d;
  // Which section of the frame it came through (the end screen marks the leaks).
  e.seg = edge * CONFIG.leakParts + Math.min(CONFIG.leakParts - 1, Math.floor((edge % 2 ? e.y / H : e.x / W) * CONFIG.leakParts));
  const row = waveDef(state.wave, state.danger), grow = hpFactor(state.wave, state.danger) * (row.hp || 1);
  e.maxHp = e.hp = Math.ceil(def.hp * (def.boss ? 1 + (grow - 1) * CONFIG.bossGrowth : grow));
  e.speed = def.speed * (1 + CONFIG.speedGrowth * (state.wave - 1)) * (state.danger >= 3 ? 1 + CONFIG.danger.speed : 1) * (row.rush || 1); e.r = def.r; e.flash = 0; e.burnt = 0; e.slowUntil = 0;
  e.mode = 0; e.timer = Math.round((def.wait || 0) * CONFIG.tickRate); e.charges = 0; e.struck = false;
  e.stuck = 0; e.detour = false; e.leap = !!def.leap; e.par = -1; e.carry = 0;
  e.spin = random(state) * Math.PI * 2;
  e.hitAt.fill(-9999);
  rt.alive++;
  if (i >= rt.top) rt.top = i + 1;
  if (def.bag) e.timer = -1; // a thief has no target yet
  if (def.sats) { // the Gegen-Kern circles the core: its place is an angle and a distance
    e.spin = Math.atan2(e.y - CY, e.x - CX); e.ring = d;
    e.timer = Math.round(def.callEvery * CONFIG.tickRate);
    callSats(state, e, i);
  }
  return e;
}

export function spawn(state, plan) {
  edgePoint(plan.edge, plan.t, point);
  if (plan.clump) { // a loose clump around the entry point
    point.x += (random(state) - 0.5) * 2 * CONFIG.swarmSpread;
    point.y += (random(state) - 0.5) * 2 * CONFIG.swarmSpread;
  }
  spawnAt(state, plan.type, point.x, point.y, plan.edge);
}

/** Fills the ring of satellites around the Gegen-Kern `e` (pool index `at`). */
function callSats(state, e, at) {
  const def = CONFIG.enemies[e.type];
  for (let k = e.charges; k < def.sats; k++) {
    const sat = spawnAt(state, 'sat', e.x, e.y, e.edge);
    if (!sat) return;
    sat.par = at; sat.spin = (k / def.sats) * Math.PI * 2;
    e.charges++;
  }
}

function dropLight(state, e) {
  const def = CONFIG.enemies[e.type];
  const rt = state.rt, chance = def.bonus ? 1 : def.lightChance * rt.dropScale;
  // A thief drops its loot in any case; its own light follows the chance of the wave.
  let val = e.carry + (chance < 1 && random(state) >= chance ? 0 : def.light);
  if (val <= 0) return;
  // Goldrand: light that falls close to the frame is worth more.
  if (rt.m.edgeLight && Math.min(e.x, W - e.x, e.y, H - e.y) < CONFIG.edgeBand) val += rt.m.edgeLight;
  let i = 0;
  while (i < rt.shards.length && rt.shards[i].alive) i++;
  if (i === rt.shards.length) { rt.shards[0].val += val; return; } // pool full: the light is not lost
  const s = rt.shards[i];
  s.alive = true; s.x = e.x; s.y = e.y; s.val = val; s.born = rt.waveTick;
  if (i >= rt.shardTop) rt.shardTop = i + 1;
}

/**
 * Damage to one enemy. `ang` is the direction the blow travels (for the splinters and for shields).
 * `burn` = quiet damage over time (no hit spark).
 */
export function hurt(state, e, dmg, ang, burn = false) {
  const def = CONFIG.enemies[e.type];
  if (def.shield && Math.cos(ang) * e.dx + Math.sin(ang) * e.dy < def.front) { // blow against its walking direction
    dmg *= 1 - def.shield;
    if (!burn) emit('block', e.x, e.y, ang, 0);
  }
  // Gegen-Kern: while a satellite lives, most of every blow is lost.
  if (def.sats && e.charges > 0) dmg *= def.guarded;
  // Notstrom: a core in danger makes every blow harder.
  if (state.rt.m.surge && state.core.hp < state.core.maxHp * CONFIG.core.surgeBelow) dmg *= 1 + state.rt.m.surge;
  e.hp -= dmg;
  e.flash = burn ? 2 : 4;
  if (e.hp > 0) {
    if (!burn) emit('hit', e.x, e.y, ang, 0);
    // Every quarter of its life lost: the frame closes in by one step and the satellites return.
    if (def.stages && e.mode < def.stages && e.hp <= e.maxHp * (1 - (e.mode + 1) / (def.stages + 1))) {
      e.mode++;
      state.rt.inset = e.mode * CONFIG.shrink;
      callSats(state, e, state.rt.enemies.indexOf(e));
      emit('shrink', e.x, e.y, e.mode, state.rt.inset);
    }
    return;
  }
  e.alive = false;
  state.rt.alive--;
  state.stats.kills++;
  if (state.rt.focus < CONFIG.focus.max) state.rt.focus = Math.min(CONFIG.focus.max, state.rt.focus + CONFIG.focus.perKill);
  if (e.par >= 0) { // a satellite falls: its Gegen-Kern loses cover
    const boss = state.rt.enemies[e.par];
    if (boss.alive && boss.charges > 0) boss.charges--;
  }
  dropLight(state, e);
  emit(def.boss ? 'bossDown' : 'kill', e.x, e.y, ang, e.r);
  if (def.split) { // two halves walk on, side by side
    const nx = -e.dy * def.splitGap, ny = e.dx * def.splitGap;
    spawnAt(state, def.split, e.x + nx, e.y + ny, e.edge);
    spawnAt(state, def.split, e.x - nx, e.y - ny, e.edge);
  }
}

function hitCore(state, e, hit) {
  const rt = state.rt, m = rt.m;
  if (m.thorns) { // Dornen: every hit on the core answers with a shock wave
    const r2 = CONFIG.core.thornsRadius * CONFIG.core.thornsRadius;
    for (let i = 0; i < rt.top; i++) {
      const o = rt.enemies[i];
      if (!o.alive || o === e) continue;
      const dx = o.x - CX, dy = o.y - CY;
      if (dx * dx + dy * dy < r2) hurt(state, o, m.thorns, Math.atan2(dy, dx));
    }
    emit('pulse', CX, CY, CONFIG.core.thornsRadius, -1);
  }
  if (rt.shield > 0) { rt.shield--; emit('shielded', e.x, e.y, Math.atan2(e.y - CY, e.x - CX), rt.shield); return; }
  if (!state.demo) {
    if (state.core.hp <= hit && m.revive && !state.revived) { // Letztes Licht: once, the core does not fall – it strikes back
      state.revived = true;
      hit = 0;
      state.core.hp = Math.ceil(state.core.maxHp * CONFIG.core.reviveShare);
      const r2 = CONFIG.core.reviveRadius * CONFIG.core.reviveRadius;
      for (let i = 0; i < rt.top; i++) {
        const o = rt.enemies[i];
        if (!o.alive || o === e) continue;
        const dx = o.x - CX, dy = o.y - CY;
        if (dx * dx + dy * dy < r2) hurt(state, o, CONFIG.enemies[o.type].boss ? CONFIG.core.reviveBlast : o.maxHp, Math.atan2(dy, dx));
      }
      emit('pulse', CX, CY, CONFIG.core.reviveRadius, -1);
      emit('revive', CX, CY, 0, 0);
    }
    state.core.hp = Math.max(0, state.core.hp - hit);
    state.last.damage += hit;
    state.stats.hitsFrom[e.edge] += hit;
    state.stats.leak[e.seg] += hit;
    state.stats.by[e.type] = (state.stats.by[e.type] || 0) + hit;
  }
  emit('coreHit', e.x, e.y, Math.atan2(e.y - CY, e.x - CX), hit);
}

/** The boss waits at the frame, calls a swarm, then charges in a straight line to the far side. */
function moveBoss(state, e, def) {
  const rt = state.rt;
  if (e.mode === 0) {
    if (!e.struck) { // aim once at the start of the wait, so the player sees the lane before the charge
      // Past the core at first; every charge passes closer, the later ones go through it.
      const miss = Math.max(0, def.miss - def.missStep * e.charges) * (random(state) < 0.5 ? -1 : 1);
      const d = Math.hypot(CX - e.x, CY - e.y) || 1, ang = Math.atan2(CY - e.y, CX - e.x) + Math.asin(Math.min(0.9, miss / d));
      e.dx = Math.cos(ang); e.dy = Math.sin(ang);
      e.struck = true;
    }
    if (--e.timer > 0) return;
    e.mode = 1; e.struck = false;
    emit('bossCharge', e.x, e.y, Math.atan2(e.dy, e.dx), 0);
    return;
  }
  e.x += e.dx * def.charge * DT; e.y += e.dy * def.charge * DT;
  const dx = CX - e.x, dy = CY - e.y, reach = CONFIG.core.r + e.r;
  if (!e.struck && dx * dx + dy * dy < reach * reach) { e.struck = true; hitCore(state, e, def.hit); }
  if (e.x < e.r || e.x > W - e.r || e.y < e.r || e.y > H - e.r) {
    if (e.dx * (e.x - CX) + e.dy * (e.y - CY) <= 0) return; // still on its way in from the frame
    e.x = Math.min(W - e.r, Math.max(e.r, e.x)); e.y = Math.min(H - e.r, Math.max(e.r, e.y));
    e.mode = 0; e.timer = Math.round(def.wait * CONFIG.tickRate); e.charges++; e.struck = false;
    e.edge = e.x <= e.r ? 3 : e.x >= W - e.r ? 1 : e.y <= e.r ? 0 : 2;
    emit('bossStop', e.x, e.y, e.edge, 0);
    for (let k = 0; k < def.callCount && rt.alive < CONFIG.pool.enemies - 8; k++) {
      spawnAt(state, def.call, e.x + (random(state) - 0.5) * 120, e.y + (random(state) - 0.5) * 120, e.edge);
    }
  }
}

/** The Gegen-Kern circles the core and spirals in. It calls help in turns; at the core it strikes once and is gone. */
function moveAnticore(state, e, def) {
  const rt = state.rt;
  e.ring -= (e.ring > def.hold ? def.sink * 30 : def.sink) * DT; // it comes in fast, then sinks slowly
  e.spin += def.turn * DT;
  // It stays inside the frame it has closed itself (so every path can still reach it).
  const lo = e.ring > def.hold ? 0 : rt.inset + e.r + 10;
  e.x = Math.min(W - lo, Math.max(lo, CX + Math.cos(e.spin) * e.ring));
  e.y = Math.min(H - lo, Math.max(lo, CY + Math.sin(e.spin) * e.ring));
  e.dx = -Math.sin(e.spin); e.dy = Math.cos(e.spin);
  if (--e.timer <= 0) {
    e.timer = Math.round(def.callEvery * CONFIG.tickRate);
    const type = def.call[Math.floor(rt.waveTick / e.timer) % def.call.length];
    for (let k = 0; k < def.callCount && rt.alive < CONFIG.pool.enemies - 8; k++) {
      spawnAt(state, type, e.x + (random(state) - 0.5) * 90, e.y + (random(state) - 0.5) * 90, e.edge);
    }
    emit('bossStop', e.x, e.y, e.edge, 0);
  }
  if (e.ring < CONFIG.core.r + e.r) { e.alive = false; rt.alive--; hitCore(state, e, def.hit); }
}

/** A thief walks to the nearest light, takes it, and flees to the frame with a full bag. Returns false while it has nothing to do. */
function moveThief(state, e, def, dist) {
  const rt = state.rt;
  if (e.mode === 0) {
    let s = e.timer >= 0 ? rt.shards[e.timer] : null;
    if (!s || !s.alive) { // look for the nearest light (only when the last target is gone)
      let best = Infinity;
      e.timer = -1; s = null;
      for (let i = 0; i < rt.shardTop; i++) {
        const o = rt.shards[i];
        if (!o.alive) continue;
        const d2 = (o.x - e.x) * (o.x - e.x) + (o.y - e.y) * (o.y - e.y);
        if (d2 < best) { best = d2; e.timer = i; s = o; }
      }
    }
    if (s) {
      const dx = s.x - e.x, dy = s.y - e.y, d = Math.hypot(dx, dy) || 1;
      if (d < e.r + dist) { s.alive = false; e.carry += s.val; e.timer = -1; emit('steal', s.x, s.y, 0, s.val); if (++e.charges >= def.bag) e.mode = 1; }
      else { e.dx = dx / d; e.dy = dy / d; e.x += e.dx * dist; e.y += e.dy * dist; }
      return true;
    }
    if (!e.carry) { // nothing to take: it walks to the core like everyone else
      const d = Math.hypot(CX - e.x, CY - e.y) || 1;
      e.dx = (CX - e.x) / d; e.dy = (CY - e.y) / d;
      return false;
    }
    e.mode = 1;
  }
  if (e.mode === 1) { // away from the core, straight to the frame
    const d = Math.hypot(e.x - CX, e.y - CY) || 1;
    e.dx = (e.x - CX) / d; e.dy = (e.y - CY) / d; e.mode = 2;
  }
  e.x += e.dx * dist; e.y += e.dy * dist;
  if (e.x < 0 || e.x > W || e.y < 0 || e.y > H) {
    e.alive = false; rt.alive--;
    state.last.stolen += e.carry;
    emit('stolen', e.x, e.y, 0, e.carry);
  }
  return true;
}

/**
 * Mirror walls: an enemy that walks into one slides along it to the nearer end. Returns true when it did.
 * An enemy that has slid for too long breaks through (so a closed ring of walls can never hold a wave forever).
 */
function walkAround(state, e, dist) {
  const B = CONFIG.band;
  if (e.stuck >= B.stuck || e.leap) return false;
  for (let b = 0; b < state.bands.length; b++) {
    const band = state.bands[b], ang = band.a * B.step, tx = Math.cos(ang), ty = Math.sin(ang);
    let along = (e.x - band.x) * tx + (e.y - band.y) * ty;
    const end = along >= 0 ? 1 : -1;
    along = along > B.len / 2 ? B.len / 2 : along < -B.len / 2 ? -B.len / 2 : along;
    const dx = e.x - (band.x + tx * along), dy = e.y - (band.y + ty * along), d = Math.hypot(dx, dy), gap = e.r + 7;
    if (d >= gap || e.dx * dx + e.dy * dy >= 0) continue; // not at the wall, or walking away from it
    e.x += tx * end * dist + (dx / (d || 1)) * (gap - d) * 0.2;
    e.y += ty * end * dist + (dy / (d || 1)) * (gap - d) * 0.2;
    e.stuck += DT; e.detour = true;
    return true;
  }
  return false;
}

export function moveEnemies(state) {
  const rt = state.rt;
  const coreR = CONFIG.core.r;
  rt.jamN = 0;
  // Anchor fields slow enemies; the strongest field counts.
  let fields = 0;
  for (const u of state.units) {
    const def = CONFIG.units[u.type];
    if (!def.field) continue;
    fieldX[fields] = u.x; fieldY[fields] = u.y; fieldR2[fields] = def.field * def.field; fieldKeep[fields++] = 1 - def.slow[u.tier - 1];
  }
  for (let i = 0; i < rt.top; i++) {
    const e = rt.enemies[i];
    if (!e.alive) continue;
    const def = CONFIG.enemies[e.type];
    e.px = e.x; e.py = e.y;
    if (e.flash > 0) e.flash--;
    if (e.kb > 0) { // thrown back by the core pulse: fast at first, then slower; afterwards it heads for the core again
      const d = Math.hypot(e.x - CX, e.y - CY) || 1, v = (CONFIG.pulse.push * 2 * e.kb) / (KB * (KB + 1));
      e.x = Math.min(W, Math.max(0, e.x + ((e.x - CX) / d) * v)); e.y = Math.min(H, Math.max(0, e.y + ((e.y - CY) / d) * v));
      if (--e.kb === 0) { const n = Math.hypot(CX - e.x, CY - e.y) || 1; e.dx = (CX - e.x) / n; e.dy = (CY - e.y) / n; }
      continue;
    }
    if (def.sats) { moveAnticore(state, e, def); continue; }
    if (def.boss) { moveBoss(state, e, def); continue; }
    if (e.par >= 0) { // a satellite rides around its Gegen-Kern; without it, it heads for the core
      const boss = rt.enemies[e.par], bd = CONFIG.enemies[boss.type];
      if (boss.alive && bd.sats) {
        e.spin += bd.satTurn * DT;
        e.x = boss.x + Math.cos(e.spin) * bd.satRing; e.y = boss.y + Math.sin(e.spin) * bd.satRing;
        continue;
      }
      e.par = -1;
      const d = Math.hypot(CX - e.x, CY - e.y) || 1;
      e.dx = (CX - e.x) / d; e.dy = (CY - e.y) / d;
    }
    if (def.jam && rt.jamN < rt.jams.length / 2) { rt.jams[rt.jamN * 2] = e.x; rt.jams[rt.jamN * 2 + 1] = e.y; rt.jamN++; }
    let keep = e.slowUntil > rt.waveTick ? CONFIG.slowShare : 1;
    for (let f = 0; f < fields; f++) {
      const dx = e.x - fieldX[f], dy = e.y - fieldY[f];
      if (dx * dx + dy * dy < fieldR2[f] && fieldKeep[f] < keep) keep = fieldKeep[f];
    }
    if (def.bag && moveThief(state, e, def, e.speed * keep * DT)) continue;
    if (!walkAround(state, e, e.speed * keep * DT)) {
      if (e.detour) { // past the wall: head for the core again
        const d = Math.hypot(CX - e.x, CY - e.y) || 1;
        e.dx = (CX - e.x) / d; e.dy = (CY - e.y) / d; e.detour = false;
      }
      e.x += e.dx * e.speed * keep * DT; e.y += e.dy * e.speed * keep * DT;
    }
    const dx = CX - e.x, dy = CY - e.y, reach = coreR + e.r;
    if (dx * dx + dy * dy < reach * reach) {
      e.alive = false;
      rt.alive--;
      hitCore(state, e, def.hit * (waveDef(state.wave, state.danger).hit || 1));
    }
  }
}
const fieldX = new Float32Array(CONFIG.slots), fieldY = new Float32Array(CONFIG.slots);
const fieldR2 = new Float32Array(CONFIG.slots), fieldKeep = new Float32Array(CONFIG.slots);
