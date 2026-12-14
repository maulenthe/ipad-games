// Night simulation: spawning, movement, automatic defences, and projectiles.
import { CONFIG } from '../config.js';
import { random } from '../engine/rng.js';
import { attackEntrance, compassOf, pointOnPath, spawnDistance } from './map.js';
import { buildingDef, isRoadBarrier } from './rules.js';
import { noteDamage, raidHit, recordNightReport } from './night-report.js';
import { synergyBonus } from './synergies.js';
import { morning } from './day.js';
import { castleArrowDamage, castleRange, councilManaCap, councilManaRate, hasDecree, trapCooldownFactor } from './council.js';
import { stepTroops, damageTroop, troopNear } from './troops.js';
import { goesAround } from './detour.js';
import { fortress, guardBow } from './fortress.js';
import { enemyHpFactor } from './waves.js';
import { dropLoot, lootLeft, plunderTarget, plunders, takeLoot } from './plunder.js';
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
  const hp = Math.round(def.hp * enemyHpFactor(state.campaign, state.night));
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
  if (t.loot) return lootLeft(state, state.slots[t.id]) > 0;
  return isAlive(state.slots[t.id].building);
}

function findTarget(state, e, def, path) {
  const wall = def.flying ? null : wallAhead(state, path, e.d);
  if (wall && !goesAround(wall, def) && e.d >= wall.d - def.reach - 1) return { kind: 'slot', id: wall.slot };
  const troop = def.flying ? null : troopNear(state, e, def.reach);
  if (troop) return { kind: 'troop', id: troop.id };
  // QA 10.12.: a vanguard goes for the gold in houses, farms and mines near its road first.
  if (!e.way && plunders(state, e, def)) {
    const loot = plunderTarget(state, e.x, e.y);
    if (loot) return { kind: 'slot', id: loot.id, loot: true };
  }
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

function startFlee(e) {
  e.flee = CONFIG.nights.vanguardFlee;
  e.target = null; e.way = null;
}

/** QA 09.12.: once its raid share is taken, a vanguard runs away from the keep and is gone (no kill).
 * A raider with a sack of loot runs the same way (QA 10.12.).
 * Returns 0 (no flight), 1 (running away) or 2 (gone from the field). */
function flee(state, e, def, dt) {
  if (e.flee == null) {
    if (!state.nightReport.retreated?.includes(e.pathId)) return 0;
    startFlee(e);
  }
  const dist = Math.hypot(e.x, e.y) || 1;
  e.ux = e.x / dist; e.uy = e.y / dist;
  e.x += e.ux * def.speed * dt; e.y += e.uy * def.speed * dt;
  e.flee -= dt;
  if (e.flee > 0) return 1;
  state.enemies.splice(state.enemies.indexOf(e), 1);
  return 2;
}

function lootAgain(state, e) {
  const slot = plunderTarget(state, e.x, e.y);
  return slot ? { kind: 'slot', id: slot.id, loot: true } : null;
}

/** Off the road towards a building to plunder. True while still walking. */
function walkToLoot(e, def, slot, dt) {
  const dx = slot.x - e.x; const dy = slot.y - e.y;
  const dist = Math.hypot(dx, dy) || 1;
  const stop = def.reach + CONFIG.map.slotRadius * 0.5;
  // Balance 13.12.: a float hair above `stop` gave a zero step forever – the night never ended.
  if (dist - stop < CONFIG.map.arriveEpsilon) return false;
  e.offRoad = true;
  e.ux = dx / dist; e.uy = dy / dist;
  const step = Math.min(dist - stop, def.speed * dt);
  e.x += e.ux * step; e.y += e.uy * step;
  return true;
}

function stepEnemies(state, dt) {
  for (let i = 0; i < state.enemies.length; i++) {
    const e = state.enemies[i];
    if (e.burnTime > 0) {
      damageEnemy(state, e, e.burn * Math.min(dt, e.burnTime));
      e.burnTime = Math.max(0, e.burnTime - dt);
      if (e.hp <= 0) { i--; continue; }
    }
    const slowed = Math.min(dt, e.slowTime ?? 0);
    if (slowed) e.slowTime = Math.max(0, e.slowTime - dt);
    const def = CONFIG.enemies[e.type];
    const fled = flee(state, e, def, dt);
    if (fled) { if (fled === 2) i--; continue; }
    const path = state.paths[e.pathId];
    if (def.support) healAlly(state, e, def.support, dt);
    if (e.hit > 0) e.hit -= dt;
    if (e.way) { walkAround(e, def, path, dt - slowed * (e.slow ?? 0)); continue; }
    if (!targetValid(state, e.target)) {
      // Off the road, a raider only looks for more loot; with none left it runs.
      e.target = e.offRoad ? lootAgain(state, e) : findTarget(state, e, def, path);
      if (e.offRoad && !e.target) { startFlee(e); continue; }
    }
    if (e.target?.loot && walkToLoot(e, def, state.slots[e.target.id], dt - slowed * (e.slow ?? 0))) continue;

    if (e.target) {
      e.cd -= dt;
      if (e.cd <= 0) {
        e.cd = def.interval;
        if (e.target.kind === 'castle') {
          const damage = raidHit(state, e.pathId, def.damage);
          noteDamage(state, e.pathId, Math.min(state.castle.hp, damage));
          state.castle.hp -= damage;
          state.castle.hit = CONFIG.fx.hitFlash;
          if (state.castle.hp <= 0) {
            state.castle.hp = 0;
            const breach = path.walls.findLast(({ slot }) => state.nightReport.breaches.includes(slot));
            const breachedSlot = breach ? state.slots[breach.slot] : null;
            const standingWall = path.walls.some(({ slot }) => isRoadBarrier(state.slots[slot].building));
            const entrance = attackEntrance(path);
            state.result = {
              direction: path.name,
              side: compassOf(entrance.x, entrance.y),
              enemy: def.name,
              breach: breachedSlot ? path.name : null,
              breachBuilding: breachedSlot?.building?.type ?? null,
              defence: def.flying && standingWall ? 'overflown' : standingWall ? null : 'open',
            };
            state.phase = 'lost';
            recordNightReport(state);
            return;
          }
        } else if (e.target.kind === 'troop') {
          const t = state.troops.find((x) => x.id === e.target.id);
          if (t) damageTroop(state, t, def.damage);
        } else {
          const slot = state.slots[e.target.id];
          const b = slot.building;
          const thorns = buildingDef(b.type, b.level, b.path).thorns;
          const mult = slot.kind === 'wall' ? def.wallDamage ?? 1 : 1;
          const damage = def.damage * mult * (1 - synergyBonus(state, slot, 'armor'));
          noteDamage(state, e.pathId, Math.min(b.hp, damage), slot.id);
          // The raider grabs one sack before the building can fall, then runs with it.
          if (e.target.loot) { e.loot = takeLoot(state, e, slot); e.lootFrom = slot.id; }
          if (damageSlot(state, slot, damage) && slot.kind === 'wall') {
            state.nightReport.breaches.push(slot.id);
          }
          if (e.loot) {
            pushFx(state, { kind: 'loot', x: slot.x, y: slot.y, gold: e.loot, t: CONFIG.fx.loot, max: CONFIG.fx.loot });
            startFlee(e);
          }
          if (thorns) {
            damageEnemy(state, e, thorns);
            if (e.hp <= 0) i--;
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
    if (e.d >= spawnDistance(state.paths[e.pathId]) || e.flee != null || e.offRoad) return false;
  }
  return true;
}

/** Sim ticks per frame while nothing happens on screen: the march to the camps (every map), short marches between fights in Steinkrone. 1 = normal. */
export function approachSteps(state) {
  if (state.phase !== 'night' || state.projectiles.length || state.strikes.length || state.fx.length) return 1;
  if (inPrelude(state)) return CONFIG.nights.approach.preludeSteps;
  return canAdvanceCitadel(state) ? CONFIG.nights.approach.steps : 1;
}

export function canAdvanceApproach(state) {
  return approachSteps(state) > 1;
}

/** In Steinkrone, advance short marches between fights at a faster pace. */
function canAdvanceCitadel(state) {
  if (state.campaign !== 'citadel' || !state.wave.next) return false;
  const { queue, next } = state.wave;
  const left = state.enemies.length + queue.length - next;
  if (!left || left > CONFIG.nights.approach.maxEnemies) return false;
  for (let i = next; i < queue.length; i++) {
    if (CONFIG.enemies[queue[i].type].boss) return false;
  }
  if (!state.enemies.length) return true;
  if (pickTarget(state, 0, 0, castleRange(state))) return false;
  for (const enemy of state.enemies) {
    const def = CONFIG.enemies[enemy.type];
    if (def.boss || targetValid(state, enemy.target) || findTarget(state, enemy, def, state.paths[enemy.pathId])) return false;
  }
  const radiusSquared = CONFIG.troops.engageRadius ** 2;
  for (const troop of state.troops) {
    if (troop.retreat) continue;
    if (troop.target != null || state.enemies.some(enemy =>
      (enemy.x - troop.postX) ** 2 + (enemy.y - troop.postY) ** 2 <= radiusSquared)) return false;
  }
  for (const slot of state.slots) {
    const b = slot.building;
    if (!isAlive(b)) continue;
    const def = buildingDef(b.type, b.level, b.path);
    if (def.range && pickTarget(state, slot.x, slot.y, def.range + synergyBonus(state, slot, 'range'))) return false;
    if (def.triggerRadius && b.charges > 0 && b.cd <= 0 && state.enemies.some(enemy => !CONFIG.enemies[enemy.type].flying
      && (enemy.x - slot.x) ** 2 + (enemy.y - slot.y) ** 2 <= def.triggerRadius ** 2)) return false;
  }
  return true;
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
      ? pickTarget(state, s.x, s.y, def.range + synergyBonus(state, s, 'range'))
      : null;
    if (!t) { b.cd = 0; continue; }
    b.cd = def.interval;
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
  // QA 10.12.: a raider caught with his sack drops it, and the gold flies back to its building.
  if (e.loot) {
    const home = state.slots[e.lootFrom];
    pushFx(state, { kind: 'loot', back: true, x: e.x, y: e.y, tx: home?.x ?? e.x, ty: home?.y ?? e.y, gold: e.loot, t: CONFIG.fx.loot, max: CONFIG.fx.loot });
    dropLoot(state, e);
  }
}

function damageEnemy(state, e, dmg) {
  e.hp -= dmg;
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

function blast(state, x, y, radius, damage) {
  pushFx(state, { kind: 'blast', x, y, r: radius, t: CONFIG.fx.explosion, max: CONFIG.fx.explosion });
  const radiusSquared = radius * radius;
  let hits = 0;
  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const enemy = state.enemies[i];
    if ((enemy.x - x) ** 2 + (enemy.y - y) ** 2 > radiusSquared) continue;
    damageEnemy(state, enemy, damage);
    hits++;
  }
  return hits;
}

function stepTraps(state, dt) {
  const log = state.nightReport;
  const discount = trapCooldownFactor(state);
  for (const { x, y, building } of state.slots) {
    if (building?.type !== 'fireTrap' || building.ruined || building.charges <= 0) continue;
    building.cd = Math.max(0, building.cd - dt);
    if (building.cd > 0 || !state.enemies.length) continue;
    const trap = buildingDef(building.type, building.level, building.path);
    const triggered = state.enemies.some((enemy) => !CONFIG.enemies[enemy.type].flying &&
      (enemy.x - x) ** 2 + (enemy.y - y) ** 2 <= trap.triggerRadius ** 2);
    if (!triggered) continue;
    const kills = state.stats.kills;
    log.trapTriggers++;
    log.trapHits += blast(state, x, y, trap.blastRadius, trap.damage);
    log.trapKills += state.stats.kills - kills;
    building.charges -= 1;
    building.cd = trap.cooldown * discount;
  }
}

function stepStrikes(state, dt) {
  for (let i = state.strikes.length - 1; i >= 0; i--) {
    const s = state.strikes[i];
    s.t -= dt;
    if (s.t > 0) continue;
    state.strikes.splice(i, 1);
    blast(state, s.x, s.y, s.radius, s.damage);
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
    // A vanguard that fled sends nobody else tonight.
    if (!state.nightReport.retreated?.includes(w.queue[w.next].pathId)) spawnEnemy(state, w.queue[w.next]);
    w.next += 1;
  }
  stepEnemies(state, dt);
  treadGrass(state);
  if (state.phase !== 'night') return;
  stepTraps(state, dt);
  stepTroops(state, dt, damageEnemy);
  stepShooters(state, dt);
  stepProjectiles(state, dt);
  stepStrikes(state, dt);
  stepFx(state, dt);
  if (w.next >= w.queue.length && state.enemies.length === 0 && state.strikes.length === 0) morning(state);
}
