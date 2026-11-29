// Enemies walking the path, towers shooting with ammo from their input store.
import { CONFIG } from '../config.js';
import { getMap, pointOnPath } from './map.js';
import { getNetwork, def, centerOf } from './network.js';
import { capOf, ammoUse } from './tech.js';
import { towerStats } from './towers.js';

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
    let speed = d.speed;
    if (e.slowT > 0) { speed *= e.slowF; e.slowT = Math.max(0, e.slowT - dt); }
    e.pos += speed * dt;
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
export function hitDamage(type, amount, pierce = 0) {
  const armor = Math.max(0, (CONFIG.enemies[type].armor ?? 0) - pierce);
  return Math.max(CONFIG.combat.minDamage, amount - armor);
}

/** Applies a hit; src (a tower, optional) gets the dealt damage credited for its info panel. */
export function damageEnemy(state, e, amount, src = null, pierce = 0) {
  if (e.hp <= 0) return;
  const dmg = Math.min(e.hp, hitDamage(e.type, amount, pierce));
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

/** Takes ammo for `units` shots-worth (fractional debt for "Munitionseffizienz"). */
function consumeAmmo(state, b, good, units) {
  b.ammoDebt += ammoUse(state, units);
  const take = Math.min(b.input[good], Math.floor(b.ammoDebt + 1e-9));
  b.ammoDebt = Math.max(0, b.ammoDebt - take);
  b.input[good] -= take;
  b.used[good] = (b.used[good] ?? 0) + take;
}

const hitList = []; // reused list of enemies hit by a multi-shot

export function stepTowers(state, dt) {
  const net = getNetwork(state);
  for (const b of state.buildings) {
    if (!def(b.type).tower) continue;
    const t = towerStats(b);
    const ammo = b.input[t.ammo];
    if (!net.online(b)) b.status = 'offline';
    else if (ammo < t.ammoPerShot) b.status = 'noAmmo';
    else if (ammo < capOf(state, b, t.ammo) * CONFIG.logistics.lowAmmoAt) b.status = 'lowAmmo';
    else b.status = 'ok';
    b.cooldown = Math.max(0, b.cooldown - dt);
    if (b.cooldown > 0 || ammo < t.ammoPerShot) continue;
    const c = centerOf(b);
    const target = findTarget(state, c.x, c.y, t.range, b.target, t.minRange);
    if (!target) continue;
    if (t.splash && state.shells.length >= CONFIG.combat.maxShells) continue;
    b.cooldown = t.interval;
    b.shots += 1;
    state.stats.shots += 1;
    if (t.splash) {
      consumeAmmo(state, b, t.ammo, t.ammoPerShot);
      // Lob a shell to where the target will be when it lands.
      const e = CONFIG.enemies[target.type];
      const ahead = target.pos + e.speed * (target.slowT > 0 ? target.slowF : 1) * t.flight;
      pointOnPath(getMap(state.mapId), ahead, tmp);
      b.aim = Math.atan2(tmp.y - c.y, tmp.x - c.x);
      state.shells.push({ src: b.id, x0: c.x, y0: c.y, x: tmp.x, y: tmp.y, pos: ahead, t: 0, dur: t.flight });
      continue;
    }
    // Direct fire; "Bolzenhagel" hits several targets, 1 ammo unit per target.
    hitList.length = 0;
    hitList.push(target);
    for (let k = 1; k < t.multi && k <= Math.floor(b.input[t.ammo] / t.ammoPerShot) - 1; k++) {
      const extra = nextTarget(state, c.x, c.y, t.range, t.minRange, target);
      if (!extra) break;
      hitList.push(extra);
    }
    consumeAmmo(state, b, t.ammo, t.ammoPerShot * hitList.length);
    b.aim = Math.atan2(target.y - c.y, target.x - c.x);
    for (const e of hitList) {
      pushFx(state, { kind: 'shot', id: e.id, x: c.x, y: c.y, x2: e.x, y2: e.y, ttl: 0.12, max: 0.12 });
      damageEnemy(state, e, t.damage, b, t.pierce);
    }
  }
}

/** Closest enemy to `from` in range that is not yet in hitList (for multi-shots). */
function nextTarget(state, x, y, range, minRange, from) {
  let best = null;
  let bestD = Infinity;
  const r2 = range * range;
  const min2 = minRange * minRange;
  for (const e of state.enemies) {
    if (e.hp <= 0 || hitList.includes(e)) continue;
    const dx = e.x - x;
    const dy = e.y - y;
    const d2 = dx * dx + dy * dy;
    if (d2 > r2 || d2 < min2) continue;
    const df = (e.x - from.x) ** 2 + (e.y - from.y) ** 2;
    if (df < bestD) { bestD = df; best = e; }
  }
  return best;
}

/** Splash hit at (x, y): damage, slow and hit flash for every enemy within r. */
function explode(state, src, t, x, y, r, dmg) {
  const r2 = r * r;
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    const dx = e.x - x;
    const dy = e.y - y;
    if (dx * dx + dy * dy > r2) continue;
    damageEnemy(state, e, dmg, src, t.pierce);
    if (t.slow) { e.slowT = Math.max(e.slowT ?? 0, t.slowTime); e.slowF = t.slow; }
    pushFx(state, { kind: 'hit', id: e.id, ttl: CONFIG.anim.hitFlash, max: CONFIG.anim.hitFlash });
  }
  pushFx(state, { kind: 'blast', x, y, r, ttl: CONFIG.anim.blastTime, max: CONFIG.anim.blastTime });
}

/** Mortar shells in flight: on landing they hit every enemy within the splash radius. */
export function stepShells(state, dt) {
  const list = state.shells;
  const C = CONFIG.combat;
  let w = 0;
  for (let i = 0; i < list.length; i++) {
    const k = list[i];
    k.t += dt;
    if (k.t < k.dur) { list[w++] = k; continue; }
    const src = state.buildings.find((b) => b.id === k.src);
    if (!src) continue; // tower demolished while the shell flew
    const t = towerStats(src);
    explode(state, src, t, k.x, k.y, t.splash, t.damage);
    if (t.mine) {
      let own = 0;
      for (const m of state.mines) if (m.src === src.id) own++;
      if (own < C.minesPerTower && state.mines.length < C.maxMines) {
        state.mines.push({ id: state.nextId++, src: src.id, x: k.x, y: k.y, ttl: C.mineLife, arm: C.mineArm });
      }
    }
  }
  list.length = w;
}

/** Sticky mines ("Haftminen"): explode when an enemy comes close, vanish after mineLife. */
export function stepMines(state, dt) {
  const list = state.mines;
  if (!list.length) return;
  const C = CONFIG.combat;
  const trig2 = C.mineTrigger * C.mineTrigger;
  let w = 0;
  for (let i = 0; i < list.length; i++) {
    const m = list[i];
    m.ttl -= dt;
    const src = state.buildings.find((b) => b.id === m.src);
    if (m.ttl <= 0 || !src) continue;
    if (m.arm > 0) { m.arm -= dt; list[w++] = m; continue; }
    let fire = false;
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      if ((e.x - m.x) ** 2 + (e.y - m.y) ** 2 <= trig2) { fire = true; break; }
    }
    if (fire) {
      const t = towerStats(src);
      explode(state, src, t, m.x, m.y, t.splash, t.damage * C.mineShare);
      continue;
    }
    list[w++] = m;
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
