// Night simulation: spawning, movement, automatic defences, and projectiles.
import { CONFIG } from '../config.js';
import { random } from '../engine/rng.js';
import { attackEntrance, compassOf, pointOnPath, spawnDistance } from './map.js';
import { buildingDef, isRoadBarrier } from './rules.js';
import { noteDamage, recordNightReport } from './night-report.js';
import { synergyBonus, towerRange } from './synergies.js';
import { morning } from './day.js';
import { castleArrowDamage, castleRange, councilManaCap, councilManaRate, hasDecree, mageCooldownFactor } from './council.js';
import { stepTroops, damageTroop, troopNear } from './troops.js';
import { goesAround } from './detour.js';
import { fortress, guardBow } from './fortress.js';
import { enemyHpFactor } from './waves.js';
import { treadGrass } from './trails.js';

const isAlive = (b) => b && !b.ruined;
const LIM = CONFIG.limits;

// Object pool for projectiles (STANDARDS §3). Pooled objects are plain data, so saves stay simple.
const projectilePool = [];

function pushFx(state, fx) {
  if (state.fx.length < LIM.fx) state.fx.push(fx);
}

const tmp = { x: 0, y: 0, ux: 0, uy: 0 };

/** First standing road defence at or ahead of distance d, or null. */
export function wallAhead(state, path, d) {
  for (const w of path.walls) {
    if (w.d < d - 0.5) continue;
    if (isRoadBarrier(state.slots[w.slot].building)) return w;
  }
  return null;
}

function spawnEnemy(state, entry) {
  const def = CONFIG.enemies[entry.type];
  const path = state.paths[entry.pathId];
  const off = (random(state) * 2 - 1) * def.laneSpread;
  const hp = Math.round(def.hp * enemyHpFactor(state.night, def.boss));
  const e = {
    id: state.nextId++, type: entry.type, pathId: entry.pathId,
    d: 0, off, x: 0, y: 0, ux: 0, uy: 0,
    hp, maxHp: hp, cd: 0, target: null, hit: 0,
  };
  placeEnemy(e, path);
  state.enemies.push(e);
}

function placeEnemy(e, path, d = e.d) {
  const p = pointOnPath(path, d, tmp);
  e.ux = p.ux; e.uy = p.uy;
  e.x = p.x - p.uy * e.off;
  e.y = p.y + p.ux * e.off;
}

/** Walk along the way around a wall; back on the road behind it, the enemy goes on as usual. */
function walkAround(e, def, path, dt) {
  const wall = path.walls.find(w => w.slot === e.way.slot);
  e.way.t += def.speed * dt;
  if (!wall?.detour || e.way.t >= wall.detour.length) {
    if (wall) e.d = Math.max(e.d, wall.d + CONFIG.walls.gap);
    e.way = null;
    placeEnemy(e, path);
    return;
  }
  placeEnemy(e, wall.detour, e.way.t);
}

function targetValid(state, t) {
  if (!t) return false;
  if (t.kind === 'castle') return true;
  if (t.kind === 'troop') return state.troops.some((x) => x.id === t.id && !x.retreat);
  return isAlive(state.slots[t.id].building);
}

function findTarget(state, e, def, path) {
  const wall = def.flying ? null : wallAhead(state, path, e.d);
  if (wall && !goesAround(wall, def) && e.d >= wall.d - def.reach - 1) return { kind: 'slot', id: wall.slot };
  const troop = def.flying ? null : troopNear(state, e, def.reach);
  if (troop) return { kind: 'troop', id: troop.id };
  const aggro = def.aggroRadius > 0 ? def.aggroRadius + CONFIG.map.slotRadius : 0;
  for (const s of state.slots) {
    if (!aggro || s.kind === 'wall' || !isAlive(s.building)) continue;
    const dx = s.x - e.x; const dy = s.y - e.y;
    if (dx * dx + dy * dy <= aggro * aggro) return { kind: 'slot', id: s.id };
  }
  if (e.d >= path.length - CONFIG.map.castle.radius - def.reach) return { kind: 'castle' };
  return null;
}

function damageSlot(state, slot, dmg) {
  const b = slot.building;
  b.hp -= dmg;
  b.hit = CONFIG.fx.hitFlash;
  if (b.hp <= 0) {
    b.hp = 0;
    b.ruined = true;
    state.stats.lost += 1;
    if (slot.kind === 'wall' && state.nightReport.fortress) state.nightReport.fortress = fortress(state).closed;
    pushFx(state, { kind: 'collapse', x: slot.x, y: slot.y, t: CONFIG.fx.explosion, max: CONFIG.fx.explosion });
    return true;
  }
  return false;
}

function healAlly(state, healer, support, dt) {
  healer.supportCd = Math.max(0, (healer.supportCd ?? 0) - dt);
  if (healer.supportCd > 0) return;
  healer.supportCd = support.interval;
  let weakest = null;
  for (const ally of state.enemies) {
    if (ally === healer || ally.hp >= ally.maxHp) continue;
    if ((ally.x - healer.x) ** 2 + (ally.y - healer.y) ** 2 > support.radius ** 2) continue;
    if (!weakest || ally.hp / ally.maxHp < weakest.hp / weakest.maxHp) weakest = ally;
  }
  if (weakest) {
    weakest.hp = Math.min(weakest.maxHp, weakest.hp + support.amount);
    pushFx(state, { kind: 'magic', x: weakest.x, y: weakest.y, r: CONFIG.map.slotRadius,
      t: CONFIG.fx.explosion, max: CONFIG.fx.explosion });
  }
}

function stepEnemies(state, dt) {
  for (let i = 0; i < state.enemies.length; i++) {
    const e = state.enemies[i];
    if (e.burnTime > 0) {
      e.hp -= e.burn * Math.min(dt, e.burnTime); // fire eats through armour
      if (e.hp <= 0) killEnemy(state, i);
      e.burnTime = Math.max(0, e.burnTime - dt);
      if (e.hp <= 0) { i--; continue; }
    }
    const slowed = Math.min(dt, e.slowTime ?? 0);
    if (slowed) e.slowTime = Math.max(0, e.slowTime - dt);
    const def = CONFIG.enemies[e.type];
    const path = state.paths[e.pathId];
    if (def.support) healAlly(state, e, def.support, dt);
    if (e.hit > 0) e.hit -= dt;
    if (e.way) { walkAround(e, def, path, dt - slowed * (e.slow ?? 0)); continue; }
    if (!targetValid(state, e.target)) e.target = findTarget(state, e, def, path);

    if (e.target) {
      e.cd -= dt;
      if (e.cd <= 0) {
        e.cd = def.interval;
        if (e.target.kind === 'castle') {
          const damage = def.damage * CONFIG.nights.keepDamage;
          noteDamage(state, e.pathId, Math.min(state.castle.hp, damage));
          state.castle.hp -= damage;
          // The introduction cannot be lost: in its first nights the keep keeps a share of its life.
          if (state.intro && state.night <= CONFIG.guide.safeNights) state.castle.hp = Math.max(state.castle.hp, state.castle.maxHp * CONFIG.guide.floor);
          state.castle.hit = CONFIG.fx.hitFlash;
          if (state.castle.hp <= 0) {
            state.castle.hp = 0;
            const breach = path.walls.findLast(({ slot }) => state.nightReport.breaches.includes(slot));
            const breachedSlot = breach ? state.slots[breach.slot] : null;
            const standingWall = path.walls.some(({ slot }) => isRoadBarrier(state.slots[slot].building));
            const entrance = attackEntrance(path);
            state.result = {
              side: compassOf(entrance.x, entrance.y), // index into TEXT.compass
              enemy: e.type,
              breach: Boolean(breachedSlot),
              defence: def.flying && standingWall ? 'overflown' : standingWall ? null : 'open',
            };
            state.phase = 'lost';
            recordNightReport(state);
            return;
          }
        } else if (e.target.kind === 'troop') {
          const t = state.troops.find((x) => x.id === e.target.id);
          // An Endgegner sweeps: his blow hits every soldier around his target, so squads slow him but never hold him for ever.
          if (t) for (const x of def.boss ? state.troops.filter(x => !x.retreat && Math.hypot(x.x - t.x, x.y - t.y) <= CONFIG.nights.bossSweep) : [t]) damageTroop(state, x, def.damage * (def.boss ? CONFIG.nights.bossTroopDamage : 1));
        } else {
          const slot = state.slots[e.target.id];
          const mult = slot.kind === 'wall' ? def.wallDamage ?? 1 : 1;
          const damage = def.damage * mult * (1 - synergyBonus(state, slot, 'armor'));
          noteDamage(state, e.pathId, Math.min(slot.building.hp, damage), slot.id);
          if (damageSlot(state, slot, damage) && slot.kind === 'wall') {
            state.nightReport.breaches.push(slot.id);
          }
        }
      }
      continue;
    }

    // Walk on; a standing palisade stops the enemy right in front of it.
    let nd = e.d + def.speed * (dt - slowed * (e.slow ?? 0));
    const wall = def.flying ? null : wallAhead(state, path, e.d);
    if (wall && goesAround(wall, def) && e.d >= wall.d - CONFIG.walls.gap - 0.5) {
      // At the wall: leave the road and walk around its end.
      e.way = { slot: wall.slot, t: 0 };
      e.target = null;
      state.nightReport.detours = (state.nightReport.detours ?? 0) + 1;
      const walls = state.nightReport.detourWalls ??= {};
      const key = path.id + ':' + wall.slot;
      walls[key] = (walls[key] ?? 0) + 1;
      continue;
    }
    if (wall) nd = Math.min(nd, wall.d - (goesAround(wall, def) ? CONFIG.walls.gap : def.reach));
    e.d = Math.max(e.d, Math.min(nd, path.length - CONFIG.map.castle.radius - def.reach));
    e.cd = Math.min(e.cd, def.interval * 0.5); // first blow comes quickly after arriving
    placeEnemy(e, path);
  }
}

/** Most advanced enemy within range of (x, y), or null. */
function pickTarget(state, x, y, range) {
  let best = null;
  let bestD = -1;
  const r2 = range * range;
  for (const e of state.enemies) {
    const dx = e.x - x; const dy = e.y - y;
    if (dx * dx + dy * dy <= r2 && e.d > bestD) { best = e; bestD = e.d; }
  }
  return best;
}

/** NK-115 (QA 13.12.): nobody has reached a camp yet and nothing fights – the march from the map edge, off screen. */
export function inPrelude(state) {
  const { queue, next } = state.wave;
  if (!state.enemies.length && next >= queue.length) return false;
  for (const e of state.enemies) {
    if (e.d >= spawnDistance(state.paths[e.pathId])) return false;
  }
  return true;
}

/** Sim ticks per frame while nothing happens on screen: the march to the camps. 1 = normal. */
export function approachSteps(state) {
  if (state.phase !== 'night' || state.projectiles.length || state.fx.length) return 1;
  return inPrelude(state) ? CONFIG.nights.approach.preludeSteps : 1;
}

function shoot(state, x, y, target, def, damage = def.damage) {
  if (state.projectiles.length >= LIM.projectiles) return;
  const p = projectilePool.pop() ?? {};
  p.x = x; p.y = y; p.targetId = target.id; p.damage = damage; p.speed = def.projectileSpeed; p.tx = target.x; p.ty = target.y;
  p.pierce = def.pierce ?? 0; p.pierceTargets = def.pierceTargets ?? 0;
  state.projectiles.push(p);
}

function freeProjectile(state, i) {
  projectilePool.push(state.projectiles[i]);
  state.projectiles.splice(i, 1);
}

function stepShooters(state, dt) {
  // A closed ring arms its road walls (NK 3.0 point 4); a fallen wall opens it again (damageSlot).
  const closed = !!state.nightReport.fortress;
  for (const s of state.slots) {
    const b = s.building;
    if (!isAlive(b)) continue;
    if (b.hit > 0) b.hit -= dt;
    const guard = closed && guardBow(s);
    const def = guard || buildingDef(b.type, b.level, b.path);
    if (!def.range) continue;
    b.cd -= dt;
    if (b.cd > 0) continue;
    const t = state.enemies.length
      ? pickTarget(state, s.x, s.y, guard ? def.range + synergyBonus(state, s, 'range') : towerRange(state, s))
      : null;
    if (!t) { b.cd = 0; continue; }
    b.cd = def.splash ? def.interval * mageCooldownFactor(state) : def.interval;
    if (guard) state.nightReport.guardShots = (state.nightReport.guardShots ?? 0) + 1;
    if (def.splash) castSplash(state, t, def);
    else shoot(state, s.x, s.y, t, def);
  }
  const c = state.castle;
  const cd = CONFIG.castle;
  if (c.hit > 0) c.hit -= dt;
  c.cd -= dt;
  if (c.cd <= 0) {
    const t = pickTarget(state, 0, 0, castleRange(state));
    if (t) {
      c.cd = cd.interval;
      shoot(state, 0, 0, t, cd, castleArrowDamage(state));
    } else c.cd = 0;
  }
}

function killEnemy(state, i) {
  const e = state.enemies[i];
  state.enemies.splice(i, 1);
  state.stats.kills += 1;
  if (CONFIG.enemies[e.type].boss) state.council.points += CONFIG.council.pointsPerBoss;
  pushFx(state, { kind: 'death', x: e.x, y: e.y, t: CONFIG.fx.death, max: CONFIG.fx.death });
}

/** Every hit on an armoured boss loses `armor` damage (at least 1 gets through): only strong towers wound him. */
function damageEnemy(state, e, dmg) {
  const { armor } = CONFIG.enemies[e.type];
  e.hp -= armor ? Math.max(1, dmg - armor) : dmg;
  e.hit = CONFIG.fx.hitFlash;
  if (e.hp <= 0) killEnemy(state, state.enemies.indexOf(e));
}

function castSplash(state, target, def) {
  const kind = def.slow ? 'frost' : 'magic';
  pushFx(state, { kind, x: target.x, y: target.y, r: def.splash, t: CONFIG.fx.explosion, max: CONFIG.fx.explosion });
  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const e = state.enemies[i];
    if ((e.x - target.x) ** 2 + (e.y - target.y) ** 2 > def.splash ** 2) continue;
    damageEnemy(state, e, def.damage * (CONFIG.enemies[e.type].magicDamageFactor ?? 1));
    if (e.hp <= 0) continue;
    // A weaker hit cannot overwrite or extend a stronger active effect.
    if (def.burn && (!(e.burnTime > 0) || def.burn >= e.burn)) {
      e.burn = def.burn;
      e.burnTime = def.burnTime;
    }
    if (def.slow && (!(e.slowTime > 0) || def.slow >= e.slow)) {
      e.slow = def.slow;
      e.slowTime = def.slowTime;
    }
  }
}

function impactProjectile(state, p, target) {
  damageEnemy(state, target, p.damage * (CONFIG.enemies[target.type].arrowDamageFactor ?? 1));
  let behind = target.d;
  for (let remaining = p.pierceTargets; remaining > 0; remaining--) {
    let next = null;
    for (const e of state.enemies) {
      if (e.pathId !== target.pathId || e.d >= behind || target.d - e.d > p.pierce) continue;
      if (!next || e.d > next.d) next = e;
    }
    if (!next) break;
    behind = next.d;
    damageEnemy(state, next, p.damage * (CONFIG.enemies[next.type].arrowDamageFactor ?? 1));
  }
}

function stepProjectiles(state, dt) {
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    let t = null;
    for (const e of state.enemies) if (e.id === p.targetId) { t = e; break; }
    if (t) { p.tx = t.x; p.ty = t.y; }
    const dx = p.tx - p.x; const dy = p.ty - p.y;
    const dist = Math.hypot(dx, dy);
    const stepLen = p.speed * dt;
    if (dist <= stepLen) {
      freeProjectile(state, i);
      if (t) impactProjectile(state, p, t);
    } else {
      p.x += (dx / dist) * stepLen;
      p.y += (dy / dist) * stepLen;
    }
  }
}

function stepFx(state, dt) {
  for (let i = state.fx.length - 1; i >= 0; i--) {
    state.fx[i].t -= dt;
    if (state.fx[i].t <= 0) state.fx.splice(i, 1);
  }
}

export function stepNight(state, dt) {
  state.nightTime += dt;
  if (hasDecree(state, 'blessing')) {
    const { blessing } = CONFIG.council.nodes;
    state.council.mana = Math.min(councilManaCap(state), state.council.mana + councilManaRate(state) * dt);
    if (state.castle.maxHp - state.castle.hp >= blessing.heal && state.council.mana >= blessing.manaCost) {
      state.castle.hp += blessing.heal;
      state.council.mana -= blessing.manaCost;
      pushFx(state, { kind: 'magic', x: 0, y: 0, r: CONFIG.map.castle.radius, t: CONFIG.fx.explosion, max: CONFIG.fx.explosion });
    }
  }
  const w = state.wave;
  while (w.next < w.queue.length && w.queue[w.next].t <= state.nightTime && state.enemies.length < LIM.enemies) {
    spawnEnemy(state, w.queue[w.next]);
    w.next += 1;
  }
  stepEnemies(state, dt);
  treadGrass(state);
  if (state.phase !== 'night') return;
  stepTroops(state, dt, damageEnemy);
  stepShooters(state, dt);
  stepProjectiles(state, dt);
  stepFx(state, dt);
  if (w.next >= w.queue.length && state.enemies.length === 0) morning(state);
}
