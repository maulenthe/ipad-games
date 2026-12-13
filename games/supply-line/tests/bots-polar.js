import { applyAction } from '../src/sim/actions.js';

// Bot build lists for map 15 "Polarnacht" (finale of Kapitel III, own face 08.12.: the fjord runs north–south). Not a test file.
// Coordinates: fjord columns 19–20, bridge (19–20, 12–13), the ice breaks after wave 8. West front: row 2 (6–17), down
// the west shore on column 17, row 23, column 3, row 15, column 13, row 9 to the west gate. East front (turned by 180°):
// up the east shore on column 22, row 2 (22–36), column 36, row 10, column 26, row 16 to the east gate. Shore strips:
// column 18 (west) and 21 (east). HQ (14–15, 4–5) with coal (10–11, 5–6) and forest (13–14, 7–8); Vorposten (24–25,
// 19–20) with forest (27–28, 18–19); ore only on the east shore (23–24, 6–7); small coal far east (36–37, 12–13).

// One crossbow at each camp, no supply chain at all.
export const PASSIVE_P = [['crossbow', 16, 3], ['crossbow', 23, 21]];

// Chain A on both banks: bolts at the HQ and at the Vorposten, crossbows at the shore lanes.
const OPEN_W = [['crossbow', 16, 3], ['crossbow', 23, 21], ['sawmill', 13, 7], ['boltshop', 12, 4], ['crossbow', 16, 7]];
const OPEN_E = [['sawmill', 27, 18], ['boltshop', 26, 21], ['crossbow', 25, 17]];
const MORE_A = [['crossbow', 11, 3], ['sawmill', 14, 8], ['crossbow', 23, 19], ['sawmill', 27, 19]];
// Chain B over the ice: coal at the HQ, two depots to the ore on the east shore, a mortar on the west strip.
const ICE_B = [['depot', 18, 6], ['colliery', 11, 5], ['depot', 21, 6], ['mine', 23, 6], ['smelter', 12, 3],
  ['foundry', 13, 3], ['mortar', 18, 4]];
// The Vorposten joins the ice depot along the east strip: one network until the thaw.
const EAST_LINK = [['depot', 23, 17], ['depot', 21, 15], ['depot', 21, 12], ['depot', 21, 9]];
// The bridge: two depots down the west strip – (18,12) links over the bridge to (21,12).
const BRIDGE = [['depot', 18, 9], ['depot', 18, 12]];
// Saboteurs: every link from the HQ to the west strip crosses the west lane. A second crossing (16,8) → (18,9).
const SHORE = [['depot', 16, 8]];
// The west front at the bridge: a crossbow and a mortar between the west lane and the hook (supplied over (18,12)).
const MID_W = [['crossbow', 16, 11], ['mortar', 16, 14]];
const FAST = [['upgrade', 16, 3, 1], ['upgrade', 16, 7, 1], ['upgrade', 23, 21, 1], ['upgrade', 25, 17, 1]];
// Luftweg: flyers come down the fjord to row 11. The flak stands on the shore strips.
const FLAK = [['gaswell', 21, 11], ['flakworks', 16, 5], ['flak', 18, 8], ['flak', 21, 10]];
// The flak away from the fjord: beside the HQ and at the Vorposten.
const FLAK_LANES = [['gaswell', 21, 11], ['flakworks', 16, 5], ['flak', 13, 4], ['flak', 24, 21]];
// More bolts at the HQ, a second mine and smelter, a second gas line for the flak.
const MORE_B = [['boltshop', 12, 6], ['mine', 23, 7], ['smelter', 14, 3], ['gaswell', 18, 7], ['flakworks', 15, 7]];
// Coal and bolts for the long match: a second colliery at the HQ, a third sawmill, a second bolt shop at the Vorposten.
const ECON = [['colliery', 11, 6], ['sawmill', 13, 8], ['boltshop', 26, 20]];
// Probe „Meisterstufe im Finale“ (09.12.): the master level right after ammo efficiency (it needs it).
const LAB = [['lab', 13, 5], ['research', 'ammoEff'], ['research', 'masterwork'], ['research', 'depot2'], ['research', 'doubleShift'], ['research', 'reserve']];
// A third flak at the bend of the air route (row 11), where the flyers leave the fjord for the west gate.
const LATE = [['mortar', 21, 3], ['mortar', 21, 18], ['flak', 16, 10],
  ['upgrade', 18, 4, 1], ['upgrade', 21, 18, 1], ['upgrade', 16, 14, 1], ['crossbow', 23, 13]];
// The late waves: the gold that piles up goes into more towers along both shores.
const LATE2 = [['mine', 24, 6], ['smelter', 15, 6], ['mortar', 18, 13], ['crossbow', 24, 12], ['mortar', 16, 12], ['crossbow', 24, 16], ['mortar', 15, 3],
  ['upgrade', 18, 13, 1], ['upgrade', 16, 12, 1], ['upgrade', 15, 3, 1]];

// Naive: only the ice – after wave 8 the HQ has no ore, its mortars and flak run dry.
export const ICE_P = [...OPEN_W, ...OPEN_E, ...ICE_B, ...FAST, ...EAST_LINK, ...FLAK, ...MORE_A, ...LAB, ...LATE.filter((o) => (o[2] < 12 && o[1] !== 16) || o[1] > 20)];
// Main bot: over the ice first, the bridge before the thaw, both banks on one network, a second crossing at the HQ.
export const BRIDGE_P = [...OPEN_W, ...OPEN_E, ...ICE_B, ...FAST, ...EAST_LINK, ...FLAK, ...ECON, ...BRIDGE, ...SHORE, ...MID_W, ...MORE_A, ...LAB, ...MORE_B, ...LATE, ...LATE2];
// The bridge plan with one crossing only: the saboteurs cut the HQ off its shore.
export const SINGLE_P = BRIDGE_P.filter((o) => !SHORE.includes(o));
// The flak away from the fjord – the air passes it.
export const CORNER_P = [...OPEN_W, ...OPEN_E, ...ICE_B, ...FAST, ...EAST_LINK, ...FLAK_LANES, ...BRIDGE, ...SHORE, ...MID_W, ...MORE_A, ...LAB, ...MORE_B,
  ...LATE.filter((o) => o[0] !== 'flak')];

// Probe „Feuer am Osttor“ (13.12.): one fire chain at the east gate, by the bend (column 26) where the late colossus
// falls – depot, pump on the oil (24–25, 13–14), refinery, flamer. Built from a wave on (fireAt below).
export const FIRE_E = [['depot', 24, 15], ['pump', 24, 13], ['refinery', 23, 15], ['flamer', 25, 15]];

/**
 * Probe „Feuer am Osttor“: a player who answers the finale late – from wave `from` the build phases go into `orders`
 * first (gold kept until each one stands), then `then` (e.g. masterTier) as before.
 */
export const fireAt = (from, orders, then = null) => {
  let k = 0;
  return (s) => {
    if (s.wave >= from && s.phase === 'build') {
      while (k < orders.length && applyAction(s, { type: 'build', building: orders[k][0], col: orders[k][1], row: orders[k][2] }).ok) k++;
      if (k < orders.length) return;
    }
    if (then) then(s);
  };
};
