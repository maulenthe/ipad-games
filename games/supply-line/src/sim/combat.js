// Enemies walking the path, towers shooting with ammo from their input store.
import { CONFIG } from '../config.js';
import { getMap, pointOnPath } from './map.js';
import { getNetwork, def, centerOf } from './network.js';
import { capOf, ammoPerShot } from './tech.js';

const tmp = { x: 0, y: 0 };

export function spawnEnemy(state, type, hpMul) {
  const e = CONFIG.enemies[type];
  const hp = Math.round(e.hp * hpMul);
  const map = getMap(state.mapId);
  pointOnPath(map, 0, tmp);
  state.enemies.push({ id: state.nextId++, type, hp, maxHp: hp, pos: 0, x: tmp.x, y: tmp.y });
}

export function stepEnemies(state, dt) {
  const map = getMap(state.mapId);
  const list = state.enemies;
  let w = 0;
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    const d = CONFIG.enemies[e.type];
    if (e.hp <= 0) continue; // killed this tick (reward already paid)
    e.pos += d.speed * dt;
    if (e.pos >= map.pathLen) {
      state.lives = Math.max(0, state.lives - d.leak);
      state.stats.leaked += 1;
      continue;
    }
    pointOnPath(map, e.pos, tmp);
    e.x = tmp.x;
    e.y = tmp.y;
    list[w++] = e;
  }
  list.length = w;
}

/**
 * Target selection within range. Modes: first (furthest along the path), last (least far),
 * strong (most HP), near (closest to the tower).
 */
export function findTarget(state, x, y, range, mode = 'first', minRange = 0) {
  let best = null;
  let bestScore = -Infinity;
  const r2 = range * range;
  const min2 = minRange * minRange;
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    const dx = e.x - x;
    const dy = e.y - y;
    const d2 = dx * dx + dy * dy;
    if (d2 > r2 || d2 < min2) continue;
    let score;
    if (mode === 'last') score = -e.pos;
    else if (mode === 'strong') score = e.hp + e.pos * 1e-3; // tie-break: further along
    else if (mode === 'near') score = -d2;
    else score = e.pos;
    if (score > bestScore) { bestScore = score; best = e; }
  }
  return best;
}

/** Damage after armour (VISION §7): armour is subtracted per hit, minDamage always gets through. */
export function hitDamage(type, amount) {
  const armor = CONFIG.enemies[type].armor ?? 0;
  return Math.max(CONFIG.combat.minDamage, amount - armor);
}

/** Applies a hit; src (a tower, optional) gets the dealt damage credited for its info panel. */
export function damageEnemy(state, e, amount, src = null) {
  if (e.hp <= 0) return;
  const dmg = Math.min(e.hp, hitDamage(e.type, amount));
  e.hp -= dmg;
  if (src) src.dealt = (src.dealt ?? 0) + dmg;
  if (e.hp <= 0) {
    const d = CONFIG.enemies[e.type];
    state.gold += d.gold;
    state.stats.kills += 1;
    const A = CONFIG.anim;
    pushFx(state, { kind: 'death', type: e.type, x: e.x, y: e.y, seed: e.id, ttl: A.deathTime, max: A.deathTime });
    pushFx(state, { kind: 'gold', x: e.x, y: e.y, text: `+${d.gold}`, ttl: 0.9, max: 0.9 });
  }
}

export function stepTowers(state, dt) {
  const net = getNetwork(state);
  for (const b of state.buildings) {
    const t = def(b.type).tower;
    if (!t) continue;
    const ammo = b.input[t.ammo];
    if (!net.online(b)) b.status = 'offline';
    else if (ammo < t.ammoPerShot) b.status = 'noAmmo';
    else if (ammo < capOf(state, b, t.ammo) * CONFIG.logistics.lowAmmoAt) b.status = 'lowAmmo';
    else b.status = 'ok';
    b.cooldown = Math.max(0, b.cooldown - dt);
    if (b.cooldown > 0 || ammo < t.ammoPerShot) continue;
    const c = centerOf(b);
    const target = findTarget(state, c.x, c.y, t.range, b.target, t.minRange ?? 0);
    if (!target) continue;
    if (t.splash && state.shells.length >= CONFIG.combat.maxShells) continue;
    // Fractional consumption ("Munitionseffizienz"): whole units are taken once the debt reaches 1.
    b.ammoDebt += ammoPerShot(state, b);
    const take = Math.floor(b.ammoDebt + 1e-9);
    b.ammoDebt -= take;
    b.input[t.ammo] -= take;
    b.used[t.ammo] = (b.used[t.ammo] ?? 0) + take;
    b.cooldown = t.interval;
    b.aim = Math.atan2(target.y - c.y, target.x - c.x);
    b.shots += 1;
    state.stats.shots += 1;
    if (t.splash) {
      // Lob a shell to where the target will be when it lands.
      pointOnPath(getMap(state.mapId), target.pos + CONFIG.enemies[target.type].speed * t.flight, tmp);
      b.aim = Math.atan2(tmp.y - c.y, tmp.x - c.x);
      state.shells.push({ src: b.id, x0: c.x, y0: c.y, x: tmp.x, y: tmp.y, t: 0, dur: t.flight, dmg: t.damage, r: t.splash });
      continue;
    }
    pushFx(state, { kind: 'shot', id: target.id, x: c.x, y: c.y, x2: target.x, y2: target.y, ttl: 0.12, max: 0.12 });
    damageEnemy(state, target, t.damage, b);
  }
}

/** Mortar shells in flight: on landing they hit every enemy within their splash radius. */
export function stepShells(state, dt) {
  const list = state.shells;
  let w = 0;
  for (let i = 0; i < list.length; i++) {
    const k = list[i];
    k.t += dt;
    if (k.t < k.dur) { list[w++] = k; continue; }
    const r2 = k.r * k.r;
    const src = state.buildings.find((b) => b.id === k.src) ?? null;
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      const dx = e.x - k.x;
      const dy = e.y - k.y;
      if (dx * dx + dy * dy <= r2) {
        damageEnemy(state, e, k.dmg, src);
        pushFx(state, { kind: 'hit', id: e.id, ttl: CONFIG.anim.hitFlash, max: CONFIG.anim.hitFlash });
      }
    }
    pushFx(state, { kind: 'blast', x: k.x, y: k.y, r: k.r, ttl: CONFIG.anim.blastTime, max: CONFIG.anim.blastTime });
  }
  list.length = w;
}

export function pushFx(state, fx) {
  if (state.fx.length >= CONFIG.sim.maxFx) state.fx.shift();
  state.fx.push(fx);
}

export function stepFx(state, dt) {
  const list = state.fx;
  let w = 0;
  for (let i = 0; i < list.length; i++) {
    const f = list[i];
    f.ttl -= dt;
    if (f.ttl > 0) list[w++] = f;
  }
  list.length = w;
}
