// Troops: trained in barracks, defend the nearest attacked road at night.
import { CONFIG } from '../config.js';
import { buildingDef, farmSupport, isRoadBarrier } from './rules.js';
import { pointOnPath } from './map.js';
import { hasDecree } from './council.js';

const T = CONFIG.troops;
const GATE = CONFIG.buildings.gate;
const GATE_RANGE_SQUARED = GATE.guardRange ** 2;
const tmp = { x: 0, y: 0, ux: 0, uy: 0 };

export function troopCount(state) {
  return state.troops.length;
}

function barracksSlots(state) {
  return state.slots.filter((s) => s.building && !s.building.ruined && s.building.type === 'barracks');
}

function troopDef(slot) {
  const b = slot.building;
  return buildingDef('barracks', b.level, b.path);
}

/** Troops a barracks holds without food from farms; upgrades raise it. */
export function troopCap(slot) {
  return troopDef(slot).troopCap ?? T.capPerBarracks;
}

export function refreshTroopHp(state, slot) {
  const hp = troopDef(slot).troopHp ?? T.hp;
  for (const t of state.troops) {
    if (t.home !== slot.id || t.guard) continue;
    t.hp = Math.round(t.hp / t.maxHp * hp);
    t.maxHp = hp;
  }
}

export function addTroop(state, slot, guard = false) {
  const hp = guard ? CONFIG.council.nodes.guard.hp : troopDef(slot).troopHp ?? T.hp;
  state.troops.push({ id: state.nextId++, home: slot.id, x: slot.x, y: slot.y + 30,
    hp, maxHp: hp, guard, cd: 0, target: null, postX: slot.x, postY: slot.y + 30, hit: 0, retreat: false });
}

/** New barracks: it brings its first troops. */
export function onBarracksBuilt(state, slot) {
  for (let i = 0; i < T.onBuild; i++) addTroop(state, slot);
}

/** Morning: heal, return home, every standing barracks trains new troops up to its cap. */
export function troopsMorning(state) {
  const counts = new Map();
  const guards = new Set();
  for (const t of state.troops) {
    const home = state.slots[t.home];
    t.hp = t.maxHp; t.cd = 0; t.target = null; t.hit = 0; t.retreat = false;
    t.x = t.postX = home.x; t.y = t.postY = home.y + 30;
    if (t.guard) guards.add(t.home);
    else counts.set(t.home, (counts.get(t.home) ?? 0) + 1);
  }
  let { food } = farmSupport(state);
  const barracks = barracksSlots(state);
  for (const b of barracks) {
    const have = counts.get(b.id) ?? 0;
    food = Math.max(0, food - Math.max(0, have - troopCap(b)));
  }
  const recruitGuard = hasDecree(state, 'guard');
  for (const b of barracks) {
    if (recruitGuard && !guards.has(b.id)) addTroop(state, b, true);
    let have = counts.get(b.id) ?? 0;
    const cap = troopCap(b);
    for (let i = 0; i < T.perMorning && (have < cap || food > 0); i++, have++) {
      addTroop(state, b);
      if (have >= cap) food--;
    }
  }
}

/** Night start: every troop takes post behind the road slot of the attacked road nearest to its barracks. */
export function assignPosts(state) {
  const attacked = state.wave.attacks.map((a) => state.paths[a.pathId]);
  const posts = attacked.map((p) => {
    // Follow the closest standing wall to the front. Old anchors still mark a default post.
    const wall = p.walls.find(({ slot }) => isRoadBarrier(state.slots[slot].building));
    const d = (wall?.d ?? p.walls[0]?.d ?? p.entryD) + T.postBehindWall;
    const pt = pointOnPath(p, d, tmp);
    return { x: pt.x, y: pt.y, px: -pt.uy, py: pt.ux };
  });
  const perHome = new Map();
  for (const t of state.troops) {
    if (!posts.length && !state.slots[t.home].rally) continue;
    const home = state.slots[t.home];
    if (home.rally) {
      // A rally point set by the player wins: the troops form a small ring around it.
      const k = perHome.get(home) || 0;
      perHome.set(home, k + 1);
      t.postX = home.rally.x + Math.cos(k * 2.4) * T.rallySpread * Math.min(1, k);
      t.postY = home.rally.y + Math.sin(k * 2.4) * T.rallySpread * Math.min(1, k);
      t.target = null;
      continue;
    }
    let best = posts[0]; let bestD = Infinity;
    for (const p of posts) {
      const d = (p.x - home.x) ** 2 + (p.y - home.y) ** 2;
      if (d < bestD) { bestD = d; best = p; }
    }
    const k = perHome.get(best) || 0;
    perHome.set(best, k + 1);
    const side = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 14; // spread across the road
    t.postX = best.x + best.px * side;
    t.postY = best.y + best.py * side;
    t.target = null;
  }
}

function enemyById(state, id) {
  for (const e of state.enemies) if (e.id === id) return e;
  return null;
}

/** Night step for troops. Returns nothing; damages enemies via the callback. */
export function stepTroops(state, dt, damageEnemy) {
  if (state.troops.length === 0) return;
  const r2 = T.engageRadius * T.engageRadius;
  const { heal } = farmSupport(state);
  const drill = hasDecree(state, 'drill') ? CONFIG.council.nodes.drill.factor : 1;
  let gates;
  for (const t of state.troops) {
    if (heal) t.hp = Math.min(t.maxHp, t.hp + heal * dt);
    const home = state.slots[t.home];
    const def = troopDef(home);
    const reach = def.troopReach ?? T.reach;
    if (t.hit > 0) t.hit -= dt;
    if (t.retreat || t.hp < t.maxHp * T.retreatBelow) {
      // Wounded: walk home, rest at the barracks and return to the post when fit again.
      t.target = null; t.retreat = true;
      const dx = home.x - t.x; const dy = home.y + 30 - t.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 1) { const k = Math.min(dist, T.speed * dt) / dist; t.x += dx * k; t.y += dy * k; }
      else if (!home.building.ruined) t.hp = Math.min(t.maxHp, t.hp + T.restHeal * dt);
      if (t.hp >= t.maxHp * T.returnAbove) t.retreat = false;
      continue;
    }
    let e = t.target != null ? enemyById(state, t.target) : null;
    if (e && (e.x - t.postX) ** 2 + (e.y - t.postY) ** 2 > r2 * 2.25) e = null; // do not chase too far
    if (!e) {
      let bestD = r2;
      for (const o of state.enemies) {
        const d = (o.x - t.postX) ** 2 + (o.y - t.postY) ** 2;
        if (d <= bestD) { bestD = d; e = o; }
      }
    }
    t.target = e ? e.id : null;
    const gx = e ? e.x : t.postX; const gy = e ? e.y : t.postY;
    const dx = gx - t.x; const dy = gy - t.y;
    const dist = Math.hypot(dx, dy);
    const stop = e ? reach * 0.8 : 1;
    if (dist > stop) {
      const stepLen = Math.min(dist - stop, T.speed * dt);
      t.x += (dx / dist) * stepLen;
      t.y += (dy / dist) * stepLen;
    }
    if (e && dist <= reach) {
      t.cd -= dt;
      if (t.cd <= 0) {
        t.cd = T.interval;
        const enemy = CONFIG.enemies[e.type];
        const bonus = enemy.mounted || enemy.boss ? def.antiHeavy ?? 1 : 1;
        gates ??= state.slots.filter((slot) => slot.building?.type === 'gate' && !slot.building.ruined);
        let gateBonus = 0;
        for (const gate of gates) {
          if ((gate.x - t.x) ** 2 + (gate.y - t.y) ** 2 <= GATE_RANGE_SQUARED) {
            const { level, path } = gate.building;
            gateBonus = Math.max(gateBonus, buildingDef('gate', level, path).guardDamage);
          }
        }
        const baseDamage = t.guard ? CONFIG.council.nodes.guard.damage : def.troopDamage ?? T.damage;
        const damage = baseDamage + gateBonus;
        damageEnemy(state, e, damage * bonus * drill);
      }
    } else {
      t.cd = Math.min(t.cd, T.interval * 0.5);
    }
  }
}

/** Enemy hits a troop; dead troops are removed. */
export function damageTroop(state, troop, dmg) {
  troop.hp -= dmg;
  troop.hit = CONFIG.fx.hitFlash;
  if (troop.hp <= 0) {
    const i = state.troops.indexOf(troop);
    if (i >= 0) state.troops.splice(i, 1);
    state.stats.troopsLost = (state.stats.troopsLost || 0) + 1;
  }
}

/** Troop within reach of the enemy (enemies fight troops that block them), or null. */
export function troopNear(state, e, reach) {
  const r2 = reach * reach;
  for (const t of state.troops) {
    if (!t.retreat && (t.x - e.x) ** 2 + (t.y - e.y) ** 2 <= r2) return t;
  }
  return null;
}
