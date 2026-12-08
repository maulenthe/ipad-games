// Bot build lists for map 7 "Salzküste" (own shape since 08.12., SL 1.1 Punkt 7). Not a test file itself.
// Coordinates: HQ at (11,2) on the spit (Nehrung) north of the lagoon (columns 10–27, rows 6–14). Forests (14–15, 0–2)
// and (21–23, 1–2) on the spit. The enemies come down column 31 (east shore), west along row 18 (south beach) and up
// column 6 (west shore) to the exit on row 3 left of the spit. Inside the horseshoe a strip of land 3 tiles wide lies
// between the path and the lagoon; carriers never cross the lagoon.

// Two crossbows at the exit corner (6,3), no supply chain at all.
export const PASSIVE_S = [['crossbow', 8, 4], ['crossbow', 9, 2]];

// Chain A next to the HQ, crossbows at the exit corner and a depot on the west shore.
const OPENING = [
  ['sawmill', 14, 1], ['boltshop', 13, 4], ['crossbow', 8, 4], ['crossbow', 9, 2], ['crossbow', 8, 2],
  ['sawmill', 14, 2], ['boltshop', 12, 4], ['depot', 9, 5], ['crossbow', 7, 6], ['crossbow', 8, 7],
];
const RESEARCH = [['lab', 10, 1], ['research', 'depot2'], ['research', 'ammoEff'], ['research', 'doubleShift'], ['research', 'reserve']];

// Down the west shore: depots every 3 tiles in the strip (column 9), crossbows next to the lane (columns 7–8).
const WEST = [
  ['depot', 9, 8], ['crossbow', 7, 9], ['crossbow', 8, 9], ['depot', 9, 11], ['crossbow', 7, 11],
  ['sawmill', 15, 1], ['boltshop', 11, 5], ['crossbow', 8, 10], ['crossbow', 8, 12],
  ['depot', 9, 14], ['crossbow', 7, 15], ['crossbow', 8, 14],
];

// The lesson (probe „Säure frisst Panzer“, 06.12.): chain E – saltworks at the lagoon next to the HQ, acid works,
// acid sprayers upstream of the crossbows on the west shore (chain B comes along: campaign.startTech).
const ACID = [['saline', 12, 5], ['acidworks', 10, 5], ['acidSprayer', 7, 13], ['acidSprayer', 7, 10]];

// The south-west corner (6,18): one depot at the end of the strip, towers there hit two lanes.
const CORNER = [
  ['depot', 9, 17], ['crossbow', 7, 17], ['crossbow', 7, 16], ['crossbow', 10, 17],
  ['upgrade', 7, 9, 0], ['upgrade', 7, 9, 0], ['upgrade', 7, 11, 0], ['upgrade', 7, 11, 0],
  ['sawmill', 14, 0], ['boltshop', 13, 5], ['crossbow', 8, 16], ['crossbow', 11, 17],
  ['upgradeDepot', 9, 5], ['upgradeDepot', 9, 8], ['upgradeDepot', 9, 11], ['upgradeDepot', 9, 14],
  ['upgrade', 7, 17, 0], ['upgrade', 7, 17, 0], ['upgrade', 7, 15, 0], ['upgrade', 7, 15, 0],
];
const SPRAY_CORNER = [['acidSprayer', 8, 17]];

// Late: along the spit to the east shore – five depots past the second forest, crossbows where the enemies come in.
const EAST = [
  ['depot', 15, 3], ['depot', 18, 3], ['depot', 21, 3], ['sawmill', 21, 2], ['boltshop', 20, 4], ['sawmill', 22, 2], ['boltshop', 22, 4],
  ['depot', 24, 3], ['depot', 27, 3], ['crossbow', 29, 2], ['depot', 28, 5], ['crossbow', 30, 4], ['crossbow', 30, 6],
  ['crossbow', 30, 3], ['crossbow', 30, 7], ['upgrade', 30, 4, 0], ['upgrade', 30, 4, 0], ['upgrade', 30, 6, 0], ['upgrade', 30, 6, 0],
];

// Crossbows only: the same network without the acid.
export const BOWS_S = [...OPENING, ...RESEARCH, ...WEST, ...CORNER, ...EAST];
// The acid on the west shore and at the corner, but never round the lagoon: the east shore stays empty.
export const WEST_S = [...OPENING, RESEARCH[0], ['research', 'chainE'], ...RESEARCH.slice(1), ...WEST.slice(0, 5), ...ACID,
  ...WEST.slice(5), ...CORNER.slice(0, 4), ...SPRAY_CORNER, ...CORNER.slice(4)];
// The main bot: the acid stands by wave 8 – like a player who researches chain E around wave 5 – then along the spit
// to the east shore, where the enemies land.
export const ACID_S = [...WEST_S, ...EAST];
