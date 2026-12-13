// Bot build lists for map 14 "Nordlager" (Kapitel III: fields run dry, a Vorposten, saboteurs). Not a test file.
// Coordinates: the path enters east on row 1, turns to row 4, goes down column 25 (past the Vorposten), west on
// row 18, up column 14, west on row 9, down column 5 and leaves west on row 22. HQ at (10,11) inside the bend of column 14, row 9 and column 5; Vorposten
// at (29,10) east of column 25. Small fields at the HQ: forest (7–8,13–14), (2–3,11), ore (10–11,18), coal (6–7,19), pond
// (6–7,16–17). Big fields at the Vorposten: forest (27–29,6–8), (29–32,17–18), ore (26–28,13–14), coal (31–32,13–14),
// pond (29–30,14). Depots reach 3 fields, the HQ 4, the Vorposten 3.

// One crossbow at each camp, no supply chain at all.
export const PASSIVE_N = [['crossbow', 13, 10], ['crossbow', 28, 12]];

// Chain A at the HQ (small forest, dry around wave 6) – crossbows where column 14 meets row 9.
const WEST = [['sawmill', 8, 13], ['boltshop', 9, 12], ['crossbow', 13, 10], ['crossbow', 12, 10], ['sawmill', 7, 13], ['crossbow', 13, 13]];
// A depot west of the HQ for column 5.
const WEST_5 = [['depot', 7, 11], ['crossbow', 6, 10], ['crossbow', 6, 12]];
// Chain A at the Vorposten (big forest), a depot for the towers at column 26.
const EAST = [['sawmill', 29, 8], ['boltshop', 28, 10], ['depot', 27, 11], ['crossbow', 26, 10], ['crossbow', 26, 12], ['sawmill', 28, 8], ['boltshop', 27, 9]];
const FAST = [['upgrade', 13, 10, 1], ['upgrade', 12, 10, 1], ['upgrade', 26, 10, 1], ['upgrade', 13, 13, 1], ['upgrade', 6, 10, 1]];
// Meisterstufe (12.12.): researched right after ammo efficiency (it needs it) – the late waves (lateHp 1.3) need tier 3.
const LAB = [['lab', 29, 9], ['research', 'ammoEff'], ['research', 'masterwork'], ['research', 'depot2'], ['research', 'reserve']]; // no Doppelschicht on Nordlager (12.12.)
// Every tower spot at the Vorposten: column 26, a depot north for row 4, a depot south for the end of column 25.
const NORTH = [['depot', 31, 8], ['crossbow', 31, 6], ['crossbow', 32, 6], ['upgrade', 31, 6, 1]];
const SOUTH = [['depot', 27, 15], ['crossbow', 26, 15], ['crossbow', 26, 16], ['upgrade', 26, 15, 1]];
// Chain B at the Vorposten: big ore and coal.
const CHAIN_B = [['mine', 27, 13], ['colliery', 31, 13], ['smelter', 30, 12], ['foundry', 31, 12]];
// The chain from the HQ to the Vorposten: 5 depots on row 11, over column 14 to the depot at (27,11).
const LINK = [['depot', 12, 11], ['depot', 15, 11], ['depot', 18, 11], ['depot', 21, 11], ['depot', 24, 11]];
// Mortars and flak at the HQ bend (grenades and iron come over the chain), gas from the pond at the HQ.
const HQ_HEAVY = [['mortar', 12, 13], ['mortar', 9, 10], ['depot', 9, 15], ['gaswell', 8, 16], ['flakworks', 10, 14], ['flak', 13, 12],
  ['mortar', 6, 11], ['flak', 8, 10], ['crossbow', 12, 14], ['upgrade', 6, 12, 1], ['mortar', 13, 14]];
// The north forest runs dry around wave 10: the network wanders to the forest south of the Vorposten.
const WANDER = [['depot', 30, 13], ['depot', 30, 15], ['sawmill', 30, 17], ['sawmill', 31, 17], ['boltshop', 31, 15]];
const MORE = [['upgrade', 12, 13, 1], ['upgrade', 9, 10, 1], ['crossbow', 26, 9], ['mortar', 26, 11], ['upgrade', 12, 14, 1]];

// Main bot: two camps, then the chain carries wood, bolts and grenades to the long part of the path at the HQ.
export const LINK_N = [...WEST, ...EAST, ...WEST_5, ...FAST, ...NORTH, ['boltshop', 28, 9], ...CHAIN_B, ...WANDER, ...LINK, ...HQ_HEAVY, ...MORE];
// The camp moves: no chain, the defence grows at the Vorposten (only column 25 there); worked-out works torn down.
// Luftweg (05.12.): the air follows column 25 past the Vorposten, then cuts to the west gate. The flak stands at that
// lane: north of the mortar and west of it, south of the HQ pond, both with Zeitzünder.
const flakMore = (a, b) => [['crossbow', 26, 9], ['mortar', 26, 11], ['upgrade', 26, 9, 1], ['upgrade', 26, 11, 1], ['gaswell', 29, 13],
  ['flakworks', 28, 12], ['flak', ...a], ['boltshop', 28, 9], ['flak', ...b], ['mortar', 33, 7], ['upgrade', 32, 6, 1], ['upgrade', 26, 16, 1]];
// Sperrfeuer (12.12.): flyers dodge every second bolt until a flak hit – the first flak stands before the flyers of W12
// (ore and the smelter first for its iron, then gas, flak works and the flak at the lane); the rest of chain B after it.
const AIR_FIRST = [['mine', 27, 13], ['smelter', 30, 12], ['gaswell', 29, 13], ['flakworks', 28, 12], ['flak', 27, 10], ['colliery', 31, 13], ['foundry', 31, 12]];
const EAST_MORE = flakMore([27, 10], [24, 15]).filter((o) => !AIR_FIRST.some((a) => a.join() === o.join()));
// Der letzte Wald (14.12., Kurs „Karten länger und tiefer“): the camp forests run dry in the late waves (W13 and W22).
// The big forest south of the bend (18–21, 20–22) is the third camp: three depots past the corner of the path at (25,18).
export const LAST_WOOD = [['depot', 27, 18], ['depot', 25, 20], ['depot', 22, 20], ['sawmill', 21, 20], ['sawmill', 21, 21]];
export const EAST_N = [...WEST, ...EAST, ...WEST_5, ...FAST, ...LAB, ...AIR_FIRST, ...NORTH, ...WANDER, ...SOUTH, ...EAST_MORE, ['upgrade', 26, 12, 1],
  ['upgrade', 27, 10, 0], ['upgrade', 24, 15, 0], ...LAST_WOOD];
// The same camp without the last forest (the plan before 14.12.): the late waves run out of bolts.
export const STAY_N = EAST_N.slice(0, -LAST_WOOD.length);
// The flak plan from before the Luftweg: both flak at the entry (row 4) – the air leaves it behind on column 25.
export const CORNER_N = [...WEST, ...EAST, ...WEST_5, ...FAST, ...LAB, ...CHAIN_B, ...NORTH, ...WANDER, ...SOUTH, ...flakMore([33, 6], [30, 6]),
  ['upgrade', 26, 12, 1], ['upgrade', 33, 6, 0], ['upgrade', 30, 6, 0]];
// Stays at home: everything at the HQ, the Vorposten unused – the small fields run dry.
export const HOME_N = [...WEST, ...WEST_5, ['upgrade', 13, 10, 1], ['upgrade', 12, 10, 1], ['depot', 9, 15], ['depot', 10, 17], ['mine', 10, 18], ['depot', 8, 18], ['colliery', 6, 19],
  ['smelter', 9, 16], ['foundry', 9, 17], ['mortar', 12, 13], ['mortar', 9, 10], ['depot', 4, 11], ['sawmill', 2, 11]];
