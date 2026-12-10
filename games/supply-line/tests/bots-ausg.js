// Bot build lists for map 8 "Ausgeschöpft" (SL-055; own shape since 08.12., SL 1.1 Punkt 7). Not a test file itself.
// Coordinates: HQ at (11,9) in the valley below the steps of an old open-pit mine. Path: row 1 (cols 0–9) → col 9
// down → row 6 (9–17) → col 17 down → row 11 (17–25) → col 25 down → row 16 (25–33) → col 33 down → the pit floor
// row 22 (33 → 4) → col 4 out at the bottom. Small forests next to the HQ (13–14,8) and (8–9,10–11) run dry first;
// bigger forests lie behind the second step (21–24,1–4), west (0–2,12–15), in the pocket (19–22,17–19), under the
// floor (10–14,23–24) and east (34–37,6–9). Ore (20–21,8–9) behind step 2, coal (14–15,14–15) in the valley.

// Two crossbows at the second step, no supply chain at all.
export const PASSIVE_A = [['crossbow', 15, 9], ['crossbow', 12, 7]];

// Chain A next to the HQ; crossbows on row 7 (under step 1) and column 15 (two tiles before step 2).
const OPENING = [
  ['sawmill', 13, 8], ['boltshop', 13, 11], ['crossbow', 15, 9], ['crossbow', 12, 7],
  ['sawmill', 14, 8], ['boltshop', 14, 11], ['crossbow', 14, 7],
  ['sawmill', 8, 10], ['sawmill', 9, 10], ['boltshop', 10, 12],
  ['lab', 11, 12], ['research', 'ammoEff'], ['research', 'doubleShift'], ['research', 'depot2'], ['research', 'reserve'],
];

// The network wanders west to the next wood; towers on the corner of step 2 (17,11).
const WANDER = [
  ['depot', 15, 10], ['depot', 18, 10], ['crossbow', 16, 12], ['crossbow', 18, 12],
  ['depot', 9, 12], ['depot', 7, 13], ['depot', 4, 13], ['boltshop', 5, 12],
  ['sawmill', 2, 13], ['sawmill', 2, 14], ['crossbow', 10, 7], ['crossbow', 15, 7],
  ['sawmill', 1, 13], ['sawmill', 2, 12], ['crossbow', 8, 8], ['crossbow', 16, 8],
];

// Chain B: ore behind step 2 (over the path), coal in the valley; mortars cover col 17 and row 11.
const CHAIN_B = [
  ['mine', 20, 8], ['smelter', 19, 10], ['depot', 14, 12], ['foundry', 15, 12],
  ['mortar', 16, 11], ['colliery', 14, 14], ['mortar', 13, 7],
  ['mine', 20, 9], ['colliery', 15, 14], ['crossbow', 19, 9],
  ['mortar', 16, 9], ['crossbow', 18, 9], ['crossbow', 11, 7],
];

// Second move: the pocket forest below step 4 before the west forest runs dry; towers at step 3.
const POCKET = [
  ['depot', 16, 14], ['depot', 19, 14], ['depot', 21, 15], ['sawmill', 20, 17], ['sawmill', 21, 17], ['boltshop', 20, 16],
  ['crossbow', 23, 13], ['crossbow', 24, 15], ['crossbow', 21, 12],
  ['sawmill', 22, 17], ['sawmill', 21, 18], ['crossbow', 23, 16], ['mortar', 22, 14],
];

// Wave 7 brings a swarm mass: on the staircase no tower sees two lanes, so the answer is „Kadenz“ on the step towers.
const RATE = [['upgrade', 15, 9, 1], ['upgrade', 12, 7, 1], ['upgrade', 14, 7, 1]];
// Late: one more depot down the pocket – crossbows on step 4 and over the pit floor, then tiers on the step towers.
const LATE = [
  ['depot', 23, 17], ['crossbow', 26, 17], ['crossbow', 23, 20], ['crossbow', 24, 18],
  ['upgrade', 15, 9, 1], ['upgrade', 12, 7, 1], ['upgrade', 16, 12, 1], ['upgrade', 18, 12, 1], ['upgrade', 23, 13, 1],
  ['upgrade', 26, 17, 1], ['upgrade', 24, 15, 1],
];
// Third move: over the path to the big forest behind step 2 (the next wood when the pocket runs dry).
const NORTH = [
  ['depot', 19, 8], ['depot', 21, 6], ['boltshop', 20, 6], ['crossbow', 19, 5], ['crossbow', 18, 7],
  ['sawmill', 21, 4], ['sawmill', 22, 4], ['sawmill', 23, 4], ['sawmill', 21, 3],
];
// The long way from the west forest: depot stages carry more (research „depot2“).
const STAGES = [['upgradeDepot', 15, 10], ['upgradeDepot', 9, 12], ['upgradeDepot', 7, 13], ['upgradeDepot', 4, 13]];
const PIERCE = [['upgrade', 15, 9, 0], ['upgrade', 14, 7, 0]];
export const MAIN_A = [...OPENING, ...RATE, ...WANDER, ...CHAIN_B.slice(0, 3), ...PIERCE, ...CHAIN_B.slice(3), ...POCKET, ...LATE, ...NORTH, ...STAGES];

// Never moves: the same defence and chain B, but every sawmill stays next to the HQ (wood runs dry in wave 5).
export const STAY_A = MAIN_A.filter(([type, col]) => type !== 'sawmill' || (col >= 8 && col <= 14));

// Probe „Werk mit Weiche“ (09.12.): a player who reads the works once the first fields run dry – from wave `from` on
// every factory takes the next stage of `way` (1 Sparwerk, 0 Tempo) as soon as the gold is there.
// Use as playBot({ each: worksFrom(12) }).
import { applyAction } from '../src/sim/actions.js';
import { checkFactoryUpgrade, factoryBranching } from '../src/sim/tech.js';
// n (Balance 10.12.): the way on at most n works – the ones that took it first keep going up.
export const worksFrom = (from, way = 1, n = Infinity) => (s) => {
  if (s.wave < from) return;
  const on = s.buildings.filter((b) => b.branch === way && factoryBranching(s, b)).length;
  let room = n - on;
  for (const b of s.buildings) {
    if (!factoryBranching(s, b) || !checkFactoryUpgrade(s, b, way).ok) continue;
    if (b.branch == null && room <= 0) continue;
    if (b.branch == null) room--;
    applyAction(s, { type: 'upgradeFactory', id: b.id, branch: way });
  }
};
