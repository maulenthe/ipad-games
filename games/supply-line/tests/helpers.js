// Shared helpers for simulation tests (not a test file itself).
import { CONFIG } from '../src/config.js';
import { createState, step, isOver } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { waveCount, waveGroups } from '../src/sim/waves.js';
import { buildingAt } from '../src/sim/buildings.js';
import { checkTowerUpgrade, nextTier, upgradeValue, tiersOf } from '../src/sim/towers.js';
import { checkDepotUpgrade, nextDepotStage, techAllowed, techCost, checkFactoryUpgrade } from '../src/sim/tech.js';
import { learnBlock } from '../src/sim/learn.js';
import { modMul } from '../src/sim/modifiers.js';
import { buildCost } from '../src/sim/talents.js';
import { upgradeBalance } from '../src/sim/supply.js';
import { grow as growStep, starving } from './grow.js';

export const DT = 1 / CONFIG.sim.tickRate;
// spend 'mixed': average upgrade tiers per tower before the bot prefers an upgrade to the next new tower.
export const MIXED_TIERS = Number(process.env.MIXED_TIERS ?? 2);

export function run(state, seconds) {
  const n = Math.round(seconds / DT);
  for (let i = 0; i < n && !isOver(state); i++) step(state, DT);
}

/**
 * Scripted bot: works through an ordered build list whenever it has enough gold.
 * Waves start on their own when the build countdown runs out.
 * Returns the final state after `untilWave` waves are over (or the game ended).
 */
// SL-055 (map 8, finite fields): retire – tear down worked-out extractors (once per second);
// cap – { type: n }: a build order of that type waits while n of them stand (a player who keeps the challenge).
export function playBot(orders, { untilWave, seed = 1, maxSeconds = 7200, spend = false, mapId = 'kohlental', difficulty = 'normal', rules = 'classic', onWave = null, modifiers = [], endless = false, retire = false, cap = null, supply = null, tierCap = null, milestone = null, deep = null, grow = false, each = null, keepLab = false, way = 0, plan = null, hard = false } = {}) {
  const s = createState(seed, mapId, difficulty, rules, modifiers);
  // Schwerer (20.12.): hard – the match as the game starts it, with the pressure of its map (CONFIG.pressure). The lesson
  // tests of the maps play without it (their numbers are the base the pressure is measured on).
  if (hard) applyAction(s, { type: 'pressure' });
  // SLC-022: supply = [from, stars] – the start delivery of a won neighbour map (campaign only).
  if (supply && !applyAction(s, { type: 'supply', from: supply[0], stars: supply[1] }).ok) throw new Error(`Lieferung abgelehnt: ${supply}`);
  untilWave ??= waveCount(s);
  let lastWave = 0;
  let next = 0;
  const pending = [];
  let steering = false;
  // Balance 07.12. („Ohne Forschung“): without research the bot skips what it would wait for forever –
  // the lab, research nodes, buildings and tiers behind research, depot stages – and later orders on those fields.
  // keepLab: builds the lab anyway (a consumer at the end of the line changes the flow).
  const noLab = modMul(s, 'research') === 0;
  const skipped = new Set();
  const skip = (o) => { if (o[0] !== 'upgrade' && o[0] !== 'target' && o[0] !== 'upgradeDepot' && o[0] !== 'research') skipped.add(`${o[1]},${o[2]}`); };
  // SL 1.1 Punkt 5 (14.12.): plan = [node, …] – the bot keeps the research that unlocks its buildings and fills the other
  // research slots of its build list with `plan`, in order (same timing as the list); the last slot takes the rest of the
  // plan (tests/tech-pick.mjs searches the plan). A tower or depot tier behind research outside the plan is skipped, and
  // so is a build that fails because the network stayed smaller.
  const own = plan ? [...plan] : null;
  let slots = own ? orders.filter((o) => o[0] === 'research' && !UNLOCKS.has(o[1])).length : 0;
  if (own && !slots) pending.push(...own.splice(0));
  const planned = (id) => !plan || plan.includes(id) || pending.includes(id) || s.tech[id];
  const maxTicks = Math.round(maxSeconds / DT);
  for (let i = 0; i < maxTicks && !isOver(s); i++) {
    while (pending.length && !techAllowed(s, pending[0])) pending.shift(); // a node this match does not offer
    while (pending.length && s.fp >= techCost(s, pending[0]) && !learnBlock(s, 'research')) {
      const r = applyAction(s, { type: 'research', node: pending.shift() });
      if (!r.ok) throw new Error(`Bot-Forschung fehlgeschlagen: ${r.reason}`);
    }
    while (next < orders.length) {
      const [building, col, row] = orders[next];
      if (noLab && ((building === 'lab' && !keepLab) || building === 'research' || skipped.has(`${col},${row}`))) { skip(orders[next]); next++; continue; }
      if (plan && skipped.has(`${col},${row}`)) { skip(orders[next]); next++; continue; } // built on a skipped field
      if (building === 'steerIron') {
        // ['steerIron']: from now on Vorrang to the flak works before air waves, else to the foundry (Frostsee probe)
        steering = true;
        next++;
        continue;
      }
      if (building === 'research') {
        // ['research', node]: researched as soon as the points are there; building goes on meanwhile.
        if (!own || UNLOCKS.has(col)) pending.push(col);
        else pending.push(...own.splice(0, --slots ? 1 : own.length));
        next++;
        continue;
      }
      if (building === 'upgrade') {
        // ['upgrade', col, row, path]: waits for gold (and research for tier 3).
        const b = buildingAt(s, col, row);
        const path = orders[next][3];
        if (!b || !nextTier(b, path)) throw new Error(`Bot-Ausbau unmöglich @${col},${row}`);
        const check = checkTowerUpgrade(s, b, path);
        if (!check.ok && check.rule === 'tech' && !planned(CONFIG.upgrades.tier3Tech)) { next++; continue; }
        if (!check.ok && (check.rule === 'gold' || check.rule === 'tech' || check.rule === 'learn' || check.rule === 'wave')) break;
        if (!check.ok && check.rule === 'max') { next++; continue; } // a tier this match does not have (campaign: tier 3)
        if (!check.ok && check.rule === 'tech' && noLab) { next++; continue; }
        const r = applyAction(s, { type: 'upgradeTower', id: b.id, path });
        if (!r.ok) throw new Error(`Bot-Ausbau fehlgeschlagen @${col},${row}: ${r.reason}`);
        next++;
        continue;
      }
      if (building === 'target') {
        // ['target', col, row, mode]: sets the target mode of the tower there (no cost).
        const b = buildingAt(s, col, row);
        const r = b && applyAction(s, { type: 'setTarget', id: b.id, mode: orders[next][3] });
        if (!r?.ok) throw new Error(`Bot-Zielwahl fehlgeschlagen @${col},${row}`);
        next++;
        continue;
      }
      if (building === 'upgradeDepot') {
        // ['upgradeDepot', col, row, branch?]: waits for gold and research.
        const b = buildingAt(s, col, row);
        const branch = orders[next][3] ?? (typeof way === 'function' ? way(s, b) : way);
        const check = checkDepotUpgrade(s, b, branch);
        if (!check.ok && noLab && (check.rule === 'max' || check.rule === 'tech')) { next++; continue; }
        if (!check.ok && check.rule === 'tech' && !planned(check.tech)) { next++; continue; }
        if (!check.ok) break;
        applyAction(s, { type: 'upgradeDepot', id: b.id, branch }); // [.., branch]: Depot mit Weiche
        next++;
        continue;
      }
      if (building === 'upgradeFactory') {
        // ['upgradeFactory', col, row, branch]: Probe „Werk mit Weiche“ – waits for gold; a missing factory is skipped.
        const b = buildingAt(s, col, row);
        const check = b ? checkFactoryUpgrade(s, b, orders[next][3] ?? 0) : { ok: false, rule: 'max' };
        if (!check.ok && check.rule === 'max') { next++; continue; }
        if (!check.ok) break;
        applyAction(s, { type: 'upgradeFactory', id: b.id, branch: orders[next][3] ?? 0 });
        next++;
        continue;
      }
      if (learnBlock(s, building)) break; // SL-022: wait until the stage opens
      if (cap?.[building] != null && s.buildings.filter((b) => b.type === building).length >= cap[building]) break;
      const need = CONFIG.buildings[building].tech;
      if (need && !s.tech[need] && noLab) { skip(orders[next]); next++; continue; }
      if (need && !s.tech[need]) break; // wait for the research
      if (s.gold < buildCost(s, building)) break;
      const r = applyAction(s, { type: 'build', building, col, row });
      if (!r.ok && Object.keys(s.cuts ?? {}).length) break; // SL-052: a saboteur cut the network – wait until it works again
      if (!r.ok && (noLab || plan)) { skip(orders[next]); next++; continue; } // its network stood behind research (e.g. a depot it skipped)
      if (!r.ok) throw new Error(`Bot-Bau fehlgeschlagen: ${building} @${col},${row}: ${r.reason}`);
      next++;
    }
    // spend: once the list is done, put spare gold into the cheapest possible tower upgrade
    // (once per simulated second) – like a player who keeps improving the defence.
    // spend 'mixed' (SL-026): build and upgrade at the same time – gold above the cost of the next
    // order goes into the cheapest upgrade, like a player who improves towers between new builds.
    if (i % Math.round(1 / DT) === 0) {
      if (each) each(s); // once per simulated second (e.g. iron-try: Vorrang on new factories)
      if (steering) steerIron(s);
      if (retire) for (const b of s.buildings.filter((o) => o.status === 'depleted')) applyAction(s, { type: 'demolish', id: b.id });
      const growing = grow && next >= orders.length; // campaign too (Paket B 08.12.: late waves of chapter III)
      // grow: a starving chain (worked-out fields, SL-055) is repaired before any tower tier
      if (growing && starving(s) && growStep(s, typeof grow === 'number' ? grow : 0, cap)) { /* built: no tier this second */ }
      else if (spend === 'surplus') spendGold(s, next < orders.length ? orderCost(s, orders[next]) : 0);
      else if (spend === 'mixed') {
        // Before the next tower: upgrade first (SL-026: a tier is worth more per gold than a new tower).
        // Before anything else (chains, depots, research): keep the gold for that order.
        const o = orders[next];
        let towers = 0;
        let tiers = 0;
        for (const b of s.buildings) if (b.ups) { towers++; tiers += b.ups[0] + b.ups[1]; }
        const towerNext = o && CONFIG.buildings[o[0]]?.tower && tiers < MIXED_TIERS * towers;
        spendGold(s, !o || towerNext ? 0 : orderCost(s, o), towerNext ? 1 : 0);
      }
      else if (spend && next >= orders.length) spendGold(s, 0, 0, tierCap, way);
      // grow (Endlos II proof): after the list, surplus goes into more towers and chain (tests/grow.js)
      if (growing) growStep(s, typeof grow === 'number' ? grow : 0, cap);
    }
    // SLC-019: milestone = (state) => id picks from an open endless offer (null: the offer stays open, nothing changes)
    if (milestone && s.milestoneOffer) applyAction(s, { type: 'milestone', id: milestone(s) });
    // SLC-018: deep = [node, …] – in endless mode research the cheapest of these repeatable nodes as soon as FP allow
    if (deep && s.endless && s.phase !== 'won') {
      const id = deep.reduce((a, b) => (techCost(s, b) < techCost(s, a) ? b : a));
      if (s.fp >= techCost(s, id)) applyAction(s, { type: 'research', node: id });
    }
    step(s, DT);
    if (onWave && s.phase !== 'wave' && s.wave !== lastWave) { lastWave = s.wave; onWave(s, next); }
    if (endless && s.phase === 'won' && s.wave < untilWave) applyAction(s, { type: 'endless' });
    if (s.phase === 'build' && s.wave >= untilWave) break;
  }
  return s;
}

/** Research that unlocks a building: a plan bot keeps these from its build list (SL 1.1 Punkt 5). */
export const UNLOCKS = new Set(Object.values(CONFIG.buildings).map((b) => b.tech).filter(Boolean));

/** Gold the bot keeps for an order (0 for research and orders that wait for something else). */
function orderCost(s, [building, col, row, path]) {
  if (building === 'research') return 0;
  if (building === 'upgrade') return nextTier(buildingAt(s, col, row), path)?.cost ?? 0;
  if (building === 'upgradeDepot') return nextDepotStage(buildingAt(s, col, row))?.cost ?? 0;
  return buildCost(s, building);
}

// tierCap: the bot never buys a tower tier above it (SLC-017: endless opens tier 3 and the Meisterstück; tests about
// other rules keep the old endless with tierCap 2).
/** SLC-019 bot policy: the first bonus of `order` that is on offer. */
/** Air enemies in wave `num` (0 after the last wave). */
export function airWave(s, num) {
  if (num > waveCount(s)) return 0;
  let n = 0;
  for (const g of waveGroups(num, s)) if (CONFIG.enemies[g.type]?.air) n += g.count;
  return n;
}

/**
 * Probe Werk-Vorrang (Frostsee): a player who reads the wave preview – Vorrang to the flak works when the next wave
 * brings flyers, else to the foundry. want = 'flakworks' | 'foundry' fixes one of them instead.
 */
export function steerIron(s, want = airWave(s, s.wave + 1) ? 'flakworks' : 'foundry') {
  for (const b of s.buildings) {
    if (b.type !== 'flakworks' && b.type !== 'foundry') continue;
    const on = b.type === want;
    if (!!b.prio !== on) applyAction(s, { type: 'setPriority', id: b.id, high: on });
  }
}

/**
 * Probe „Meisterstufe im Finale“ (Polarnacht): a player who opened tier 3 puts it on one line – path 0 (Präzision,
 * Sprengkraft, Zünder: hard hits) or path 1 (Kadenz, Taktik, Lafette: many hits). Use as playBot `each` with tierCap 2,
 * so `spend` keeps buying tiers 1–2 and the tier 3 follows the chosen line.
 */
export function masterTier(path) {
  return (s) => {
    if (!s.tech.masterwork) return;
    for (const type of ['mortar', 'flak', 'crossbow']) {
      for (const b of s.buildings) {
        if (b.type !== type || tiersOf(b)[path] !== CONFIG.upgrades.otherMax || !checkTowerUpgrade(s, b, path).ok) continue;
        applyAction(s, { type: 'upgradeTower', id: b.id, path });
        return;
      }
    }
  };
}

export const pickMilestone = (order) => (s) => order.find((id) => s.milestoneOffer.ids.includes(id)) ?? s.milestoneOffer.ids[0];
export const CHAIN_FIRST = pickMilestone(['piecework', 'longShift', 'fieldHospital', 'standardParts', 'bounty', 'warBonds']);

// way: the Weiche way of an automatic depot upgrade – 0 Umschlag, 1 Arsenal, or (s, b) => 0 | 1.
export function spendGold(s, reserve = 0, minPerGold = 0, tierCap = null, way = 0) {
  // First relieve bottlenecks: upgrade a busy depot (red in the network view).
  for (const b of s.buildings) {
    // Endless HQ IV/V are strategic choices, not automatic congestion maintenance.
    // Dedicated bots explicitly buy them and compare their opportunity cost.
    if (s.endless && b.type === 'hq' && !b.outpost && ((b.level ?? 1) >= 3
      || ((b.level ?? 1) === 2 && !techAllowed(s, 'depot3')))) continue;
    const branch = typeof way === 'function' ? way(s, b) : way;
    if (CONFIG.buildings[b.type].depot && b.load >= CONFIG.logistics.loadFull && checkDepotUpgrade(s, b, branch).ok) {
      applyAction(s, { type: 'upgradeDepot', id: b.id, branch });
      return;
    }
  }
  let best = null;
  for (const b of s.buildings) {
    if (!CONFIG.buildings[b.type].tower) continue;
    for (const path of [0, 1]) {
      const n = nextTier(b, path);
      if (!n || (tierCap != null && n.tier > tierCap) || !checkTowerUpgrade(s, b, path).ok) continue;
      if (minPerGold && (upgradeValue(b.type, tiersOf(b), path)?.perGold ?? 0) < minPerGold) continue;
      // SLC-017: a Meisterstück only where the chain feeds double ammo (a player reads the chain line on the card)
      if (n.master && !process.env.MASTER_BLIND) { const c = upgradeBalance(s, b, path); if (c && c.withUp > c.made) continue; }
      if (!best || n.cost < best.cost) best = { id: b.id, path, cost: n.cost };
    }
  }
  if (best && s.gold - best.cost >= reserve) applyAction(s, { type: 'upgradeTower', id: best.id, path: best.path });
}

// Two crossbows covering both lanes next to the HQ, no supply chain at all.
export const PASSIVE = [
  ['crossbow', 9, 5],
  ['crossbow', 8, 10],
];

// A sensible opening: one wood->bolt chain plus the same two towers, then grows.
export const SOLID = [
  ['sawmill', 11, 7],
  ['boltshop', 10, 9],
  ['crossbow', 9, 5],
  ['crossbow', 8, 10],
  ['crossbow', 7, 6],
  ['sawmill', 12, 8],
  ['boltshop', 10, 10],
  ['crossbow', 10, 11],
  ['depot', 7, 11],
  ['crossbow', 5, 11],
  ['crossbow', 12, 6],
  ['sawmill', 11, 8],
  ['boltshop', 6, 9],
  ['crossbow', 8, 13],
  ['depot', 7, 14],
  ['crossbow', 5, 14],
  ['crossbow', 8, 16],
  ['sawmill', 12, 9],
  ['boltshop', 9, 9],
  ['depot', 7, 17],
  ['crossbow', 5, 17],
  ['crossbow', 8, 19],
  ['crossbow', 6, 6],
  ['crossbow', 5, 13],
  ['crossbow', 9, 13],
  ['depot', 10, 14],
  ['crossbow', 10, 13],
  ['depot', 13, 14],
  ['sawmill', 14, 14],
  ['boltshop', 12, 15],
  ['crossbow', 12, 13],
  ['crossbow', 13, 13],
  ['sawmill', 14, 15],
  ['boltshop', 13, 15],
  ['crossbow', 9, 15],
  ['crossbow', 5, 16],
  ['crossbow', 7, 19],
  ['crossbow', 9, 19],
  ['crossbow', 6, 7],
  ['crossbow', 7, 9],
];

// Kohlental campaign: SOLID with a lab and the research of map 1.
export const LAB_K = [...SOLID.slice(0, 9), ['lab', 6, 10], ['research', 'ammoEff'], ['research', 'doubleShift'], ['research', 'depot2'],
  ['research', 'reserve'], ['research', 'masterwork'], ...SOLID.slice(9)];

// Kohlental campaign (QA-Spaß 16.12.): LAB_K plus a depot and 3 crossbows with „Langer Lauf“ at the air route (column 19),
// built around wave 11 – the bot that reads the card „Neu: Flieger“. LAB_K alone ignores the line.
export const AIR_K = [['depot', 15, 13], ['crossbow', 17, 13], ['crossbow', 17, 11], ['crossbow', 16, 13],
  ['upgrade', 17, 13, 0], ['upgrade', 17, 11, 0], ['upgrade', 16, 13, 0]];
export const LAB_K_AIR = [...LAB_K.slice(0, 40), ...AIR_K, ...LAB_K.slice(40)];

// Like SOLID, but with a lab, research "Kette B" and a grenade chain with mortars in the middle
// of the map (ore and coal between the two path lanes). cut = SOLID orders before the chain.
export function solidB(cut = 25, upgrades = false) {
  const U = (col, row, ...paths) => (upgrades ? paths.map((p) => ['upgrade', col, row, p]) : []);
  return [
    ...SOLID.slice(0, 9),
    ['lab', 6, 10],
    ['research', 'chainB'],
    ['research', 'ammoEff'],
    ['research', 'doubleShift'],
    ['research', 'reserve'],
    ...SOLID.slice(9, cut),
    ['depot', 10, 14],
    ['depot', 13, 14],
    ['depot', 15, 13],
    ['depot', 17, 14],
    ['depot', 20, 14],
    ['mine', 18, 15],
    ['colliery', 22, 15],
    ['smelter', 21, 16],
    ['foundry', 20, 17],
    ['mortar', 17, 17],
    ['mortar', 13, 17],
    ...U(9, 5, 1, 1),
    ...U(7, 6, 1),
    ...U(8, 10, 0, 0),
    ['mine', 19, 15],
    ['colliery', 22, 16],
    ['smelter', 21, 15],
    ['foundry', 17, 16],
    ['mortar', 16, 13],
    ['mortar', 18, 13],
    ['mortar', 14, 13],
    ...(upgrades ? [['research', 'masterwork']] : []),
    ...U(17, 17, 0, 1),
    ...U(13, 17, 1, 1),
    ...U(9, 5, 1),
    ...U(17, 17, 0, 0),
    ...SOLID.slice(cut).filter(([t, c, r]) => !(t === 'depot' && [10, 13].includes(c) && r === 14)),
    ['mortar', 12, 16],
    ['mortar', 19, 13],
    ['mortar', 13, 16],
    ['mortar', 20, 13],
    ['mortar', 21, 13],
    ['mortar', 22, 13],
  ];
}
export const SOLID_B = solidB();

// SOLID_B with upgrades, then chain C: depots along row 14 to the oil field on the right,
// flamethrowers next to the long middle lane and crossbows against flyers.
export function solidC() {
  return [
    ...solidB(25, true),
    ['research', 'chainC'],
    ['research', 'depot2'],
    // more bolts: a second wood field west of the HQ
    ['depot', 6, 8],
    ['sawmill', 4, 7],
    ['sawmill', 4, 8],
    ['boltshop', 7, 7],
    ['sawmill', 5, 7],
    ['sawmill', 5, 8],
    ['boltshop', 7, 8],
    ['upgradeDepot', 8, 7],
    ['depot', 23, 14],
    ['depot', 26, 14],
    ['depot', 29, 14],
    ['flamer', 24, 13],
    ['depot', 32, 14],
    ['depot', 34, 12],
    ['depot', 35, 10],
    ['pump', 36, 9],
    ['refinery', 35, 11],
    ['flamer', 27, 13],
    ['crossbow', 30, 13],
    ['crossbow', 26, 13],
    ['pump', 37, 9],
    ['refinery', 34, 11],
    ['flamer', 34, 8],
    ['upgrade', 24, 13, 1],
    ['upgrade', 27, 13, 1],
    ['flamer', 30, 15],
    ['crossbow', 25, 15],
    ['crossbow', 28, 15],
    ['upgrade', 24, 13, 1],
    ['upgrade', 24, 13, 0],
    ['upgrade', 27, 13, 0],
    ['flamer', 25, 13],
    ['upgrade', 30, 13, 1],
    ['upgrade', 30, 13, 1],
    ['upgrade', 26, 13, 1],
    ['upgrade', 26, 13, 1],
    ['pump', 36, 10],
    ['flamer', 34, 10],
    ['upgrade', 34, 8, 1],
    ['upgrade', 34, 8, 1],
    ['crossbow', 31, 13],
    ['crossbow', 23, 13],
    ['upgrade', 24, 13, 0],
    ['upgrade', 27, 13, 0],
  ];
}
export const SOLID_C = solidC();

// SOLID_C, then chain D: depots down the left side to the copper field (bottom left),
// winders there (coal comes over the network) and Tesla coils at the lower-left bend.
export function solidD() {
  return [
    ...solidC(),
    ['research', 'chainD'],
    ['research', 'depot3'],
    ['upgradeDepot', 7, 11],
    ['upgradeDepot', 13, 14],
    ['upgradeDepot', 6, 8],
    ['upgradeDepot', 20, 14],
    ['colliery', 23, 15],
    ['colliery', 23, 16],
    ['depot', 5, 19],
    ['depot', 3, 21],
    ['coppermine', 1, 22],
    ['winder', 4, 22],
    ['tesla', 4, 18],
    ['tesla', 5, 21],
    ['coppermine', 2, 22],
    ['winder', 4, 23],
    ['tesla', 7, 21],
    ['upgrade', 4, 18, 0],
    ['upgrade', 5, 21, 1],
    ['upgrade', 7, 21, 0],
    ['tesla', 4, 19],
    ['upgrade', 4, 18, 0],
    ['upgrade', 5, 21, 1],
    ['coppermine', 1, 23],
    ['winder', 5, 23],
    ['upgrade', 4, 19, 1],
    ['upgrade', 7, 21, 0],
    ['upgrade', 4, 18, 1],
    ['upgrade', 4, 18, 0],
    ['upgrade', 5, 21, 0],
    ['upgrade', 4, 19, 1],
  ];
}
export const SOLID_D = solidD();
