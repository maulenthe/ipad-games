// One fixed time step of a running wave (60 Hz). Pure game logic, no DOM.
import { CONFIG } from '../config.js';
import { random } from '../engine/rng.js';
import { emit } from './events.js';
import { placeAtHome } from './state.js';
import { planWave, hpFactor, edgePoint } from './waves.js';

const DT = 1 / CONFIG.tickRate;
const CX = CONFIG.field.w / 2, CY = CONFIG.field.h / 2;
const point = { x: 0, y: 0 };

export function beginWave(state) {
  const rt = state.rt;
  for (const e of rt.enemies) e.alive = false;
  for (const s of rt.shards) s.alive = false;
  for (const s of rt.shots) s.alive = false;
  rt.alive = 0; rt.top = 0; rt.shardTop = 0; rt.spawnAt = 0; rt.waveTick = 0;
  rt.spawns = planWave(state);
  for (const u of state.units) placeAtHome(u);
  state.last = { wave: state.wave, collected: 0, swept: 0, interest: 0, damage: 0 };
  state.phase = 'wave';
  emit('waveStart', CX, CY, state.wave, 0);
}

function spawn(state, plan) {
  const rt = state.rt;
  let i = 0;
  while (i < rt.enemies.length && rt.enemies[i].alive) i++;
  if (i === rt.enemies.length) return; // pool full: this one stays home
  const def = CONFIG.enemies[plan.type];
  const e = rt.enemies[i];
  edgePoint(plan.edge, plan.t, point);
  if (plan.clump) { // a loose clump around the entry point, pushed back inside the field
    point.x += (random(state) - 0.5) * 2 * CONFIG.swarmSpread;
    point.y += (random(state) - 0.5) * 2 * CONFIG.swarmSpread;
  }
  e.alive = true; e.type = plan.type; e.edge = plan.edge;
  e.x = e.px = point.x; e.y = e.py = point.y;
  const d = Math.hypot(CX - e.x, CY - e.y) || 1;
  e.dx = (CX - e.x) / d; e.dy = (CY - e.y) / d;
  e.maxHp = e.hp = Math.ceil(def.hp * hpFactor(state.wave));
  e.speed = def.speed; e.r = def.r; e.flash = 0;
  e.spin = random(state) * Math.PI * 2;
  e.hitAt.fill(-9999);
  rt.alive++;
  if (i >= rt.top) rt.top = i + 1;
}

function dropLight(state, e) {
  const def = CONFIG.enemies[e.type];
  if (def.lightChance < 1 && random(state) >= def.lightChance) return;
  const rt = state.rt;
  let i = 0;
  while (i < rt.shards.length && rt.shards[i].alive) i++;
  if (i === rt.shards.length) { rt.shards[0].val += def.light; return; } // pool full: the light is not lost
  const s = rt.shards[i];
  s.alive = true; s.x = e.x; s.y = e.y; s.val = def.light; s.born = rt.waveTick;
  if (i >= rt.shardTop) rt.shardTop = i + 1;
}

/** Damage to one enemy. `ang` is the direction of the blow (for the splinters). */
export function hurt(state, e, dmg, ang) {
  e.hp -= dmg;
  e.flash = 4;
  if (e.hp > 0) { emit('hit', e.x, e.y, ang, 0); return; }
  e.alive = false;
  state.rt.alive--;
  state.stats.kills++;
  dropLight(state, e);
  emit('kill', e.x, e.y, ang, e.r);
}

function moveUnit(state, u, slot) {
  const def = CONFIG.units[u.type];
  const { w, h } = CONFIG.field;
  u.px = u.x; u.py = u.y;
  if (def.path === 'orbit') {
    u.oa += (def.speed / def.orbit) * DT;
    u.x = CX + Math.cos(u.oa) * def.orbit;
    u.y = CY + Math.sin(u.oa) * def.orbit;
    u.ang = u.oa + Math.PI / 2;
  } else {
    u.x += u.vx * DT; u.y += u.vy * DT;
    const r = def.r;
    if (u.x < r) { u.x = 2 * r - u.x; u.vx = -u.vx; emit('bounce', 0, u.y, 3, slot); }
    else if (u.x > w - r) { u.x = 2 * (w - r) - u.x; u.vx = -u.vx; emit('bounce', w, u.y, 1, slot); }
    if (u.y < r) { u.y = 2 * r - u.y; u.vy = -u.vy; emit('bounce', u.x, 0, 0, slot); }
    else if (u.y > h - r) { u.y = 2 * (h - r) - u.y; u.vy = -u.vy; emit('bounce', u.x, h, 2, slot); }
    u.ang = Math.atan2(u.vy, u.vx);
  }
}

function unitActs(state, u, slot) {
  const def = CONFIG.units[u.type];
  const rt = state.rt;
  const pause = CONFIG.ramPause * CONFIG.tickRate;
  let nearest = null, best = def.range ? def.range * def.range : 0;
  for (let i = 0; i < rt.top; i++) {
    const e = rt.enemies[i];
    if (!e.alive) continue;
    const dx = e.x - u.x, dy = e.y - u.y, d2 = dx * dx + dy * dy;
    if (def.ram) {
      const reach = def.reach + e.r;
      if (d2 < reach * reach && rt.waveTick - e.hitAt[slot] >= pause) {
        e.hitAt[slot] = rt.waveTick;
        hurt(state, e, def.ram, u.ang);
        continue;
      }
    }
    if (d2 < best) { best = d2; nearest = e; }
  }
  if (def.range) {
    u.cd -= DT;
    if (u.cd <= 0 && nearest) {
      u.cd = def.fireEvery;
      const s = rt.shots.find(x => !x.alive);
      if (s) {
        const d = Math.sqrt(best) || 1;
        s.alive = true; s.x = s.px = u.x; s.y = s.py = u.y;
        s.vx = ((nearest.x - u.x) / d) * def.shotSpeed; s.vy = ((nearest.y - u.y) / d) * def.shotSpeed;
        s.dmg = def.shot; s.life = CONFIG.shotLife;
        emit('shot', u.x, u.y, Math.atan2(s.vy, s.vx), slot);
      }
    }
  }
  // Light on the path is collected in passing.
  const cr = CONFIG.collectRadius * CONFIG.collectRadius;
  for (let i = 0; i < rt.shardTop; i++) {
    const s = rt.shards[i];
    if (!s.alive) continue;
    const dx = s.x - u.x, dy = s.y - u.y;
    if (dx * dx + dy * dy > cr) continue;
    s.alive = false;
    state.light += s.val;
    state.last.collected += s.val;
    state.stats.collected += s.val;
    emit('collect', s.x, s.y, slot, s.val);
  }
}

function moveShots(state) {
  const rt = state.rt;
  const { w, h } = CONFIG.field;
  for (const s of rt.shots) {
    if (!s.alive) continue;
    s.px = s.x; s.py = s.y;
    s.x += s.vx * DT; s.y += s.vy * DT; s.life -= DT;
    if (s.life <= 0 || s.x < 0 || s.y < 0 || s.x > w || s.y > h) { s.alive = false; continue; }
    for (let i = 0; i < rt.top; i++) {
      const e = rt.enemies[i];
      if (!e.alive) continue;
      const dx = e.x - s.x, dy = e.y - s.y, reach = e.r + 5;
      if (dx * dx + dy * dy < reach * reach) {
        s.alive = false;
        hurt(state, e, s.dmg, Math.atan2(s.vy, s.vx));
        break;
      }
    }
  }
}

function moveEnemies(state) {
  const rt = state.rt;
  const coreR = CONFIG.core.r;
  for (let i = 0; i < rt.top; i++) {
    const e = rt.enemies[i];
    if (!e.alive) continue;
    e.px = e.x; e.py = e.y;
    e.x += e.dx * e.speed * DT; e.y += e.dy * e.speed * DT;
    if (e.flash > 0) e.flash--;
    const dx = CX - e.x, dy = CY - e.y, reach = coreR + e.r;
    if (dx * dx + dy * dy < reach * reach) {
      e.alive = false;
      rt.alive--;
      const hit = CONFIG.enemies[e.type].hit;
      if (!state.demo) {
        state.core.hp = Math.max(0, state.core.hp - hit);
        state.last.damage += hit;
        state.stats.hitsFrom[e.edge] += hit;
      }
      emit('coreHit', e.x, e.y, Math.atan2(-dy, -dx), hit);
    }
  }
}

function endWave(state) {
  const rt = state.rt;
  const eco = CONFIG.economy;
  let left = 0;
  for (let i = 0; i < rt.shardTop; i++) {
    const s = rt.shards[i];
    if (s.alive) { left += s.val; s.alive = false; emit('sweep', s.x, s.y, 0, s.val); }
  }
  for (const s of rt.shots) s.alive = false;
  const swept = Math.floor(left * eco.sweepShare);
  const interest = Math.min(eco.interestCap, Math.floor((state.light + swept) / eco.interestPer));
  state.light += swept + interest;
  state.last.swept = swept; state.last.left = left; state.last.interest = interest;
  for (const u of state.units) placeAtHome(u);
  emit('waveEnd', CX, CY, state.wave, swept);
  if (state.wave >= CONFIG.waves && !state.demo) { state.phase = 'won'; return; }
  if (!state.demo) state.wave++;
  state.phase = 'shop';
}

/** Advances a running wave by one tick. Does nothing in any other phase. */
export function step(state) {
  if (state.phase !== 'wave') return;
  const rt = state.rt;
  while (rt.spawnAt < rt.spawns.length && rt.spawns[rt.spawnAt].tick <= rt.waveTick) spawn(state, rt.spawns[rt.spawnAt++]);
  for (let i = 0; i < state.units.length; i++) { moveUnit(state, state.units[i], i); unitActs(state, state.units[i], i); }
  moveShots(state);
  moveEnemies(state);
  rt.waveTick++;
  if (state.core.hp <= 0) { state.phase = 'lost'; emit('lost', CX, CY, state.wave, 0); return; }
  if (rt.spawnAt >= rt.spawns.length && rt.alive === 0) endWave(state);
}
