// QA 10.12.: a vanguard plunders. Its raiders leave the road for houses, farms and mines close by,
// each grabs one sack of gold and runs. The village pays the loot from the next morning's gold,
// unless the raider falls with his sack (dropLoot).
// Pure and deterministic, no DOM.
import { CONFIG } from '../config.js';
import { buildingDef } from './rules.js';
import { pointOnPath } from './map.js';
import { isVanguard } from './waves.js';
import { goesAround, wallSegments } from './detour.js';
import { intersection } from './wall-line.js';

const L = CONFIG.nights.vanguardLoot;
const tmp = { x: 0, y: 0, ux: 0, uy: 0 };

/** Gold a building holds tonight: its morning income, a farm its fixed stores. 0 = nothing to plunder. */
export function lootCap(slot) {
  const b = slot?.building;
  if (!b || b.ruined || slot.kind === 'wall' || !L.types.includes(b.type)) return 0;
  return buildingDef(b.type, b.level, b.path).income ?? L.farmGold;
}

/** Gold still left in this building tonight. */
export function lootLeft(state, slot) {
  let taken = 0;
  for (const p of state.nightReport?.plunder ?? []) if (p.slot === slot.id) taken += p.gold;
  return Math.max(0, lootCap(slot) - taken);
}

/** True when nothing on foot must cross a standing wall line between (x, y) and the building. */
function openTo(segments, x, y, slot) {
  const a = { x, y }; const b = { x: slot.x, y: slot.y };
  for (const [ax, ay, bx, by, r] of segments) {
    if (!r && intersection(a, b, { x: ax, y: ay }, { x: bx, y: by })) return false;
  }
  return true;
}

/** The nearest building a raider at (x, y) can plunder, or null. `segments`: wallSegments(state.slots). */
export function plunderTarget(state, x, y, segments = wallSegments(state.slots)) {
  let best = null;
  let bestD = L.radius * L.radius;
  for (const slot of state.slots) {
    const d = (slot.x - x) ** 2 + (slot.y - y) ** 2;
    if (d > bestD || !lootLeft(state, slot) || !openTo(segments, x, y, slot)) continue;
    best = slot; bestD = d;
  }
  return best;
}

/** True for an enemy that may plunder tonight: a vanguard on foot that attacks buildings. */
export function plunders(state, e, def) {
  return !def.flying && def.aggroRadius > 0 && isVanguard(state, e.pathId);
}

/** By day: the buildings tonight's vanguard on this road can reach (road up to the first wall it cannot pass). */
export function plunderTargets(state, pathId) {
  if (!isVanguard(state, pathId)) return [];
  const path = state.paths[pathId];
  const segments = wallSegments(state.slots);
  const raider = CONFIG.enemies.raider;
  let end = path.length;
  for (const wall of path.walls) {
    const b = state.slots[wall.slot].building;
    if (b && !b.ruined && CONFIG.buildings[b.type].blocksRoad !== false && !goesAround(wall, raider)) { end = wall.d; break; }
  }
  const found = new Set();
  for (let d = 0; d <= end; d += L.step) {
    const p = pointOnPath(path, d, tmp);
    for (const slot of state.slots) {
      if (found.has(slot) || !lootCap(slot)) continue;
      if ((slot.x - p.x) ** 2 + (slot.y - p.y) ** 2 <= L.radius * L.radius && openTo(segments, p.x, p.y, slot)) found.add(slot);
    }
  }
  return [...found];
}

/** One raider takes one sack from the building. Returns the gold taken. */
export function takeLoot(state, e, slot) {
  const gold = Math.min(L.gold, lootLeft(state, slot));
  if (gold > 0) (state.nightReport.plunder ??= []).push({ slot: slot.id, pathId: e.pathId, gold });
  return gold;
}

/** A raider with a sack falls: his gold goes back to the village (it is not taken from the next morning). */
export function dropLoot(state, e) {
  state.nightReport.recovered = (state.nightReport.recovered ?? 0) + e.loot;
  e.loot = 0;
}

/** For the morning report: { gold, taken, recovered, buildings, type } over all roads, or null.
 * `gold` = what the village loses (taken − recovered); `type` is set when all buildings are one kind. */
export function plunderSummary(state) {
  const list = state.nightReport?.plunder ?? [];
  if (!list.length) return null;
  const slots = new Set(list.map(p => p.slot));
  const types = new Set([...slots].map(id => state.slots[id]?.building?.type));
  const taken = list.reduce((sum, p) => sum + p.gold, 0);
  const recovered = Math.min(taken, state.nightReport.recovered ?? 0);
  return { gold: taken - recovered, taken, recovered, buildings: slots.size, type: types.size === 1 ? [...types][0] : null };
}
