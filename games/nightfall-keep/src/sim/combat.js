// Night simulation: spawning, enemy movement and attacks, towers, projectiles, abilities.
import { CONFIG } from '../config.js';
import { random } from '../engine/rng.js';
import { pointOnPath } from './map.js';
import { morning } from './day.js';

const isAlive = (b) => b && !b.ruined;

export function wallOnPath(state, pathId) {
  for (const s of state.slots) if (s.kind === 'wall' && s.pathId === pathId) return s;
  return null;
}

function spawnEnemy(state, entry) {
  const def = CONFIG.enemies[entry.type];
  const path = state.paths[entry.pathId];
  const off = (random(state) * 2 - 1) * def.laneSpread;
  const p = pointOnPath(path, 0);
  state.enemies.push({
    id: state.nextId++, type: entry.type, pathId: entry.pathId,
    d: 0, off, x: p.x - path.uy * off, y: p.y + path.ux * off,
    hp: def.hp, maxHp: def.hp, cd: 0, target: null, hit: 0,
  });
}

function placeEnemy(e, path) {
  const p = pointOnPath(path, e.d);
  e.x = p.x - path.uy * e.off;
  e.y = p.y + path.ux * e.off;
}

function targetValid(state, t) {
  if (!t) return false;
  if (t.kind === 'castle') return true;
  return isAlive(state.slots[t.id].building);
}

function findTarget(state, e, def, path) {
  const wall = wallOnPath(state, e.pathId);
  if (wall && isAlive(wall.building) && e.d >= wall.pathDist - def.reach - 1 && e.d <= wall.pathDist) {
    return { kind: 'slot', id: wall.id };
  }
  const aggro = def.aggroRadius + CONFIG.map.slotRadius;
  for (const s of state.slots) {
    if (s.kind !== 'build' || !isAlive(s.building)) continue;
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
    state.fx.push({ kind: 'collapse', x: slot.x, y: slot.y, t: CONFIG.fx.explosion, max: CONFIG.fx.explosion });
  }
}

function stepEnemies(state, dt) {
  for (const e of state.enemies) {
    const def = CONFIG.enemies[e.type];
    const path = state.paths[e.pathId];
    if (e.hit > 0) e.hit -= dt;
    if (!targetValid(state, e.target)) e.target = findTarget(state, e, def, path);

    if (e.target) {
      e.cd -= dt;
      if (e.cd <= 0) {
        e.cd = def.interval;
        if (e.target.kind === 'castle') {
          state.castle.hp -= def.damage;
          state.castle.hit = CONFIG.fx.hitFlash;
          if (state.castle.hp <= 0) {
            state.castle.hp = 0;
            state.phase = 'lost';
            return;
          }
        } else {
          damageSlot(state, state.slots[e.target.id], def.damage);
        }
      }
      continue;
    }

    // Walk on; a standing wall stops the enemy right in front of it.
    let nd = e.d + def.speed * dt;
    const wall = wallOnPath(state, e.pathId);
    if (wall && isAlive(wall.building) && e.d <= wall.pathDist) nd = Math.min(nd, wall.pathDist - def.reach);
    e.d = Math.min(nd, path.length - CONFIG.map.castle.radius - def.reach);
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

function shoot(state, x, y, target, damage, speed) {
  state.projectiles.push({ x, y, targetId: target.id, damage, speed, tx: target.x, ty: target.y });
}

function stepShooters(state, dt) {
  for (const s of state.slots) {
    const b = s.building;
    if (!isAlive(b)) continue;
    if (b.hit > 0) b.hit -= dt;
    const def = CONFIG.buildings[b.type];
    if (!def.range) continue;
    b.cd -= dt;
    if (b.cd > 0) continue;
    const t = pickTarget(state, s.x, s.y, def.range);
    if (!t) { b.cd = 0; continue; }
    b.cd = def.interval;
    shoot(state, s.x, s.y, t, def.damage, def.projectileSpeed);
  }
  const c = state.castle;
  const cd = CONFIG.castle;
  if (c.hit > 0) c.hit -= dt;
  c.cd -= dt;
  if (c.cd <= 0) {
    const t = pickTarget(state, 0, 0, cd.range);
    if (t) { c.cd = cd.interval; shoot(state, 0, 0, t, cd.damage, cd.projectileSpeed); } else c.cd = 0;
  }
}

function killEnemy(state, i) {
  const e = state.enemies[i];
  state.enemies.splice(i, 1);
  state.stats.kills += 1;
  state.fx.push({ kind: 'death', x: e.x, y: e.y, t: CONFIG.fx.death, max: CONFIG.fx.death });
}

function damageEnemy(state, e, dmg) {
  e.hp -= dmg;
  e.hit = CONFIG.fx.hitFlash;
  if (e.hp <= 0) killEnemy(state, state.enemies.indexOf(e));
}

function stepProjectiles(state, dt) {
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    const t = state.enemies.find((e) => e.id === p.targetId);
    if (t) { p.tx = t.x; p.ty = t.y; }
    const dx = p.tx - p.x; const dy = p.ty - p.y;
    const dist = Math.hypot(dx, dy);
    const stepLen = p.speed * dt;
    if (dist <= stepLen) {
      state.projectiles.splice(i, 1);
      if (t) damageEnemy(state, t, p.damage);
    } else {
      p.x += (dx / dist) * stepLen;
      p.y += (dy / dist) * stepLen;
    }
  }
}

function stepStrikes(state, dt) {
  const fr = CONFIG.abilities.fireRain;
  for (let i = state.strikes.length - 1; i >= 0; i--) {
    const s = state.strikes[i];
    s.t -= dt;
    if (s.t > 0) continue;
    state.strikes.splice(i, 1);
    state.fx.push({ kind: 'blast', x: s.x, y: s.y, r: fr.radius, t: CONFIG.fx.explosion, max: CONFIG.fx.explosion });
    const r2 = fr.radius * fr.radius;
    for (let j = state.enemies.length - 1; j >= 0; j--) {
      const e = state.enemies[j];
      const dx = e.x - s.x; const dy = e.y - s.y;
      if (dx * dx + dy * dy <= r2) damageEnemy(state, e, fr.damage);
    }
  }
}

function stepFx(state, dt) {
  for (let i = state.fx.length - 1; i >= 0; i--) {
    state.fx[i].t -= dt;
    if (state.fx[i].t <= 0) state.fx.splice(i, 1);
  }
  const fr = state.abilities.fireRain;
  if (fr.cd > 0) fr.cd = Math.max(0, fr.cd - dt);
}

export function stepNight(state, dt) {
  state.nightTime += dt;
  const w = state.wave;
  while (w.next < w.queue.length && w.queue[w.next].t <= state.nightTime) {
    spawnEnemy(state, w.queue[w.next]);
    w.next += 1;
  }
  stepEnemies(state, dt);
  if (state.phase !== 'night') return;
  stepShooters(state, dt);
  stepProjectiles(state, dt);
  stepStrikes(state, dt);
  stepFx(state, dt);
  if (w.next >= w.queue.length && state.enemies.length === 0 && state.strikes.length === 0) morning(state);
}
