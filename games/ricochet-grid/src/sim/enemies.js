// Enemies: arrival, walking, the boss, damage and death.
import { CONFIG } from '../config.js';
import { random } from '../engine/rng.js';
import { emit } from './events.js';
import { hpFactor, edgePoint } from './waves.js';

const DT = 1 / CONFIG.tickRate;
const { w: W, h: H } = CONFIG.field;
const CX = W / 2, CY = H / 2;
const point = { x: 0, y: 0 };

/** Puts one enemy of `type` on the field. Returns it, or null when the pool is full. */
export function spawnAt(state, type, x, y, edge) {
  const rt = state.rt;
  let i = 0;
  while (i < rt.enemies.length && rt.enemies[i].alive) i++;
  if (i === rt.enemies.length) return null;
  const def = CONFIG.enemies[type];
  const e = rt.enemies[i];
  e.alive = true; e.type = type; e.edge = edge;
  e.x = e.px = Math.min(W, Math.max(0, x)); e.y = e.py = Math.min(H, Math.max(0, y));
  const d = Math.hypot(CX - e.x, CY - e.y) || 1;
  e.dx = (CX - e.x) / d; e.dy = (CY - e.y) / d;
  const grow = hpFactor(state.wave);
  e.maxHp = e.hp = Math.ceil(def.hp * (def.boss ? 1 + (grow - 1) * CONFIG.bossGrowth : grow));
  e.speed = def.speed; e.r = def.r; e.flash = 0; e.burnt = 0; e.slowUntil = 0;
  e.mode = 0; e.timer = Math.round((def.wait || 0) * CONFIG.tickRate); e.charges = 0; e.struck = false;
  e.stuck = 0; e.detour = false;
  e.spin = random(state) * Math.PI * 2;
  e.hitAt.fill(-9999);
  rt.alive++;
  if (i >= rt.top) rt.top = i + 1;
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

function dropLight(state, e) {
  const def = CONFIG.enemies[e.type];
  const rt = state.rt, chance = def.lightChance * rt.dropScale;
  if (chance < 1 && random(state) >= chance) return;
  let i = 0;
  while (i < rt.shards.length && rt.shards[i].alive) i++;
  if (i === rt.shards.length) { rt.shards[0].val += def.light; return; } // pool full: the light is not lost
  const s = rt.shards[i];
  s.alive = true; s.x = e.x; s.y = e.y; s.val = def.light; s.born = rt.waveTick;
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
  // Notstrom: a core in danger makes every blow harder.
  if (state.rt.m.surge && state.core.hp < state.core.maxHp * CONFIG.core.surgeBelow) dmg *= 1 + state.rt.m.surge;
  e.hp -= dmg;
  e.flash = burn ? 2 : 4;
  if (e.hp > 0) { if (!burn) emit('hit', e.x, e.y, ang, 0); return; }
  e.alive = false;
  state.rt.alive--;
  state.stats.kills++;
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
    state.core.hp = Math.max(0, state.core.hp - hit);
    state.last.damage += hit;
    state.stats.hitsFrom[e.edge] += hit;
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

/**
 * Mirror walls: an enemy that walks into one slides along it to the nearer end. Returns true when it did.
 * An enemy that has slid for too long breaks through (so a closed ring of walls can never hold a wave forever).
 */
function walkAround(state, e, dist) {
  const B = CONFIG.band;
  if (e.stuck >= B.stuck) return false;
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
    if (def.boss) { moveBoss(state, e, def); continue; }
    let keep = e.slowUntil > rt.waveTick ? CONFIG.slowShare : 1;
    for (let f = 0; f < fields; f++) {
      const dx = e.x - fieldX[f], dy = e.y - fieldY[f];
      if (dx * dx + dy * dy < fieldR2[f] && fieldKeep[f] < keep) keep = fieldKeep[f];
    }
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
      hitCore(state, e, def.hit);
    }
  }
}
const fieldX = new Float32Array(CONFIG.slots), fieldY = new Float32Array(CONFIG.slots);
const fieldR2 = new Float32Array(CONFIG.slots), fieldKeep = new Float32Array(CONFIG.slots);
