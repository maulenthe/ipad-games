// Troops: every barracks keeps one squad. At night the player sends it to a wall section; it holds that section until he moves it.
import { CONFIG } from '../config.js';
import { buildingDef, isRoadBarrier } from './rules.js';
import { pointOnPath } from './map.js';
import { hasDecree } from './council.js';
import { distToSegment } from './detour.js';
import { TEXT } from '../texts.js';

const T = CONFIG.troops;
const tmp = { x: 0, y: 0, ux: 0, uy: 0 };

export function barracksSlots(state) {
  return state.slots.filter((s) => s.building && !s.building.ruined && s.building.type === 'barracks');
}

function troopDef(slot) {
  const b = slot.building;
  return buildingDef('barracks', b.level, b.path);
}

/** Soldiers in the squad of a barracks; upgrades raise it. */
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
  for (const s of state.slots) delete s.post;
  for (const t of state.troops) {
    const home = state.slots[t.home];
    t.hp = t.maxHp; t.cd = 0; t.target = null; t.hit = 0; t.retreat = false;
    t.x = t.postX = home.x; t.y = t.postY = home.y + 30;
    if (t.guard) guards.add(t.home);
    else counts.set(t.home, (counts.get(t.home) ?? 0) + 1);
  }
  const recruitGuard = hasDecree(state, 'guard');
  for (const b of barracksSlots(state)) {
    if (recruitGuard && !guards.has(b.id)) addTroop(state, b, true);
    const have = counts.get(b.id) ?? 0;
    for (let i = have; i < Math.min(troopCap(b), have + T.perMorning); i++) addTroop(state, b);
  }
}

/** The wall section a slot belongs to: the id of the first standing road piece of its drawn wall, or null (no road, or fallen). */
export function sectionOf(state, slotId) {
  const slot = state.slots[slotId];
  if (!slot || slot.kind !== 'wall') return null;
  const parts = slot.wallLine?.parts ?? [slotId];
  return parts.find((id) => state.slots[id]?.pathId != null && isRoadBarrier(state.slots[id].building)) ?? null;
}

/** At his wall, or in the fight right around it; before that he is on his way. */
export const onPost = (t) => Math.hypot(t.x - t.postX, t.y - t.postY) <= T.guardReach;

/** Every wall section across a road: [{ id, slot, soldiers (on the wall), coming (on their way), threatened }]. */
export function wallSections(state) {
  const out = [];
  for (const slot of state.slots) {
    if (slot.kind !== 'wall' || sectionOf(state, slot.id) !== slot.id) continue;
    let soldiers = 0; let coming = 0;
    for (const t of state.troops) {
      if (state.slots[t.home].post !== slot.id) continue;
      if (onPost(t)) soldiers++; else coming++;
    }
    out.push({ id: slot.id, slot, soldiers, coming, threatened: enemiesNear(state, slot) });
  }
  return out;
}

/** The wall section a tap at (x, y) means, or null: the nearest one, a threatened one first when both are in reach. A ring wall counts for the
 * gate section it joins. `reach` in world px. */
export function sectionAt(state, x, y, reach) {
  return sectionHit(state, x, y, reach)?.id ?? null;
}

/** The same with how far the finger is from it: { id, d } or null (a threatened section counts as nearer). */
export function sectionHit(state, x, y, reach) {
  let best = null, bestD = reach;
  const sections = wallSections(state);
  const near = ({ start, end }) => distToSegment(start.x, start.y, end.x, end.y, x, y);
  for (const { id, slot, threatened } of sections) {
    let d = slot.wallLine ? near(slot.wallLine) : Math.hypot(slot.x - x, slot.y - y) - CONFIG.walls.postHalf;
    for (const other of state.slots) {
      if (!other.building || other.kind !== 'wall' || other.pathId != null || !other.wallLine || !slot.wallLine) continue;
      const mine = [slot.wallLine.start, slot.wallLine.end]; const its = [other.wallLine.start, other.wallLine.end];
      if (mine.some(p => its.some(q => Math.hypot(p.x - q.x, p.y - q.y) < 8))) d = Math.min(d, near(other.wallLine) + Math.hypot(slot.x - x, slot.y - y) * T.farTap);
    }
    if (threatened) d -= T.threatPull;
    if (d < bestD) { bestD = d; best = id; }
  }
  return best === null ? null : { id: best, d: bestD };
}

function enemiesNear(state, slot) {
  const parts = slot.wallLine?.parts ?? [slot.id];
  return state.enemies.some((e) => parts.some((id) => {
    const p = state.slots[id];
    return p.pathId === e.pathId && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 <= T.threatReach ** 2;
  }));
}

/** Squads the player can send: a standing barracks with soldiers, without a post or with a post nobody threatens. */
export function freeSquads(state) {
  return barracksSlots(state).filter((s) => {
    if (!state.troops.some((t) => t.home === s.id)) return false;
    const post = s.post == null ? null : state.slots[s.post];
    return !post || sectionOf(state, s.post) === null || !enemiesNear(state, post);
  });
}

/** The keep as a post (a tap on the keep at night): squads sent there stand in front of it, towards the enemy. */
export const KEEP_POST = -1;

/** Enemies stand at the keep: the walls no longer matter. */
export function keepThreatened(state) {
  const r = CONFIG.map.castle.radius + T.keepAlarm;
  return state.enemies.some((e) => e.x * e.x + e.y * e.y <= r * r);
}

/** Every free squad that is not there yet runs to the keep and stands between it and the nearest enemy (without one: tonight's main
 * road). Returns how many squads went. */
export function guardKeep(state) {
  const squads = freeSquads(state).filter((s) => s.post !== KEEP_POST);
  if (!squads.length) return 0;
  let foe = null, best = Infinity;
  for (const e of state.enemies) { const d = e.x * e.x + e.y * e.y; if (d < best) { best = d; foe = e; } }
  if (!foe) { const path = state.paths[state.wave.attacks[0].pathId]; foe = pointOnPath(path, path.length - T.threatReach, tmp); }
  const face = Math.atan2(foe.y, foe.x);
  const r = CONFIG.map.castle.radius + T.keepPost;
  const there = state.slots.filter((s) => s.post === KEEP_POST).length;
  squads.forEach((home, i) => {
    home.post = KEEP_POST;
    const row = there + i;
    let k = 0;
    for (const t of state.troops) {
      if (t.home !== home.id) continue;
      const a = face + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * T.spread / r;
      t.postX = Math.cos(a) * (r + row * T.spread); t.postY = Math.sin(a) * (r + row * T.spread);
      t.target = null;
      k++;
    }
  });
  return squads.length;
}

/** A wall of tonight's attack has fallen and enemies still come over its road: the fight moves to the keep. */
export function wallBroken(state) {
  if (state.phase !== 'night') return false;
  return state.wave.attacks.some(({ pathId }) => {
    const { walls } = state.paths[pathId];
    return walls.length > 0 && walls.every(({ slot }) => !isRoadBarrier(state.slots[slot].building)) && state.enemies.some((e) => e.pathId === pathId);
  });
}

/** What the night's hint says about the squads: { idle: without a post, atKeep, movable: all the player can send, alarm: enemies at
 * the keep, broken: a wall of tonight's attack has fallen }. */
export function squadStatus(state) {
  const free = freeSquads(state);
  return { idle: free.filter((s) => s.post == null).length, atKeep: free.filter((s) => s.post === KEEP_POST).length, movable: free.length,
    alarm: keepThreatened(state), broken: wallBroken(state) };
}

/** The nearest free squad for a wall section, squads without a post first; { squad } or { reason }. */
export function squadFor(state, section) {
  const slot = state.slots[section];
  const free = freeSquads(state).filter((s) => s.post !== section);
  if (!free.length) {
    if (!barracksSlots(state).length) return { reason: TEXT.no.noSquad };
    return { reason: barracksSlots(state).some(s => s.post === section) ? TEXT.no.squadThere : TEXT.no.squadBusy };
  }
  const at = (s) => state.troops.find((t) => t.home === s.id);
  const far = (s) => { const t = at(s); return Math.hypot(t.x - slot.x, t.y - slot.y) + (s.post == null ? 0 : 10000); };
  return { squad: free.reduce((a, b) => (far(b) < far(a) ? b : a)) };
}

/** Sends a squad behind a wall section: a row along the wall, on the keep's side. */
export function postSquad(state, home, section) {
  const wall = state.slots[section];
  const path = state.paths[wall.pathId];
  const p = pointOnPath(path, wall.d + T.postBehindWall, tmp);
  const taken = state.slots.filter((s) => s !== home && s.post === section).length;
  home.post = section;
  let k = 0;
  for (const t of state.troops) {
    if (t.home !== home.id) continue;
    const side = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * T.spread;
    const back = taken * T.spread;
    t.postX = p.x - p.uy * side + p.ux * back;
    t.postY = p.y + p.ux * side + p.uy * back;
    t.target = null;
    k++;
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
  const drill = hasDecree(state, 'drill') ? CONFIG.council.nodes.drill.factor : 1;
  for (const t of state.troops) {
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
        const baseDamage = t.guard ? CONFIG.council.nodes.guard.damage : def.troopDamage ?? T.damage;
        damageEnemy(state, e, baseDamage * bonus * drill);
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
