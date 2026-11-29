// Bot build lists for map 2 "Messingküste" (SL-012). Not a test file itself.
// Coordinates: HQ at (24,10). North lane rows 2/6/9, south lane rows 13/17/21, junction at
// column 22, shared tail on row 11 to the left edge.

// Two crossbows at the junction, no supply chain at all.
export const PASSIVE_M = [
  ['crossbow', 23, 10],
  ['crossbow', 23, 12],
];

const U = (col, row, ...paths) => paths.map((p) => ['upgrade', col, row, p]);

// Opening: chain A next to the HQ, towers at the junction, a lab, depots towards both forests.
export const OPEN_M = [
  ['sawmill', 26, 8],
  ['boltshop', 26, 10],
  ['crossbow', 23, 10],
  ['crossbow', 23, 12],
  ['crossbow', 24, 8],
  ['sawmill', 27, 8],
  ['boltshop', 26, 11],
  ['crossbow', 24, 14],
  ['crossbow', 21, 10],
  ['sawmill', 26, 7],
  ['boltshop', 27, 10],
  ['lab', 27, 11],
  ['research', 'depot2'],
  ['research', 'chainB'],
  ['research', 'ammoEff'],
  ['research', 'doubleShift'],
  ['research', 'reserve'],
  ['crossbow', 25, 14],
  ['depot', 28, 10],
  ['sawmill', 28, 7],
  ['sawmill', 28, 8],
  ['boltshop', 29, 10],
  ['crossbow', 25, 8],
  ['depot', 28, 12],
  ['sawmill', 27, 14],
  ['sawmill', 28, 14],
  ['boltshop', 29, 12],
  ['crossbow', 23, 8],
  ['crossbow', 23, 14],
  ['sawmill', 28, 15],
  ['boltshop', 28, 11],
  ...U(23, 10, 1),
  ...U(23, 12, 1),
  ['upgradeDepot', 24, 10],
];

// Chain B west of the junction: depots to ore and coal, mortars around the junction.
export const CHAIN_B_M = [
  ['depot', 21, 12],
  ['depot', 19, 12],
  ['depot', 17, 12],
  ['depot', 18, 14],
  ['mine', 16, 13],
  ['colliery', 19, 14],
  ['smelter', 18, 13],
  ['foundry', 20, 13],
  ['mortar', 20, 10],
  ['mortar', 21, 15],
  ...U(23, 10, 1),
  ...U(23, 12, 1),
  ['mine', 16, 14],
  ['colliery', 19, 15],
  ['smelter', 17, 13],
  ['foundry', 20, 14],
  ['mortar', 19, 10],
  ['mortar', 20, 16],
  ['research', 'masterwork'],
  ...U(20, 10, 0, 1),
  ...U(21, 15, 0, 1),
  ['crossbow', 30, 8],
  ['crossbow', 30, 14],
  ...U(24, 8, 1, 1),
  ...U(24, 14, 1, 1),
  ['mortar', 18, 10],
  ['crossbow', 29, 8],
  ['crossbow', 29, 14],
];

// Chain C at the coast east of the HQ, flamers in the corners of both lanes (column 31).
export const CHAIN_C_M = [
  ['research', 'chainC'],
  ['upgradeDepot', 28, 10],
  ['depot', 31, 10],
  ['depot', 32, 12],
  ['upgradeDepot', 31, 10],
  ['upgradeDepot', 28, 12],
  ['pump', 34, 11],
  ['refinery', 33, 11],
  ['flamer', 30, 7],
  ['flamer', 30, 15],
  ['pump', 34, 12],
  ['refinery', 33, 10],
  ['upgrade', 30, 7, 1],
  ['upgrade', 30, 15, 1],
  ['flamer', 32, 8],
  ['flamer', 32, 14],
  ['upgrade', 30, 7, 1],
  ['upgrade', 30, 15, 1],
  ['upgrade', 30, 7, 0],
  ['upgrade', 30, 15, 0],
  ['crossbow', 32, 7],
  ['crossbow', 32, 15],
  ['upgrade', 32, 8, 1],
  ['upgrade', 32, 14, 1],
  ['upgrade', 32, 8, 1],
  ['upgrade', 32, 14, 1],
];

// Chain D: depots down to the copper field (bottom left). The coal is short: one colliery feeds the winders.
export const CHAIN_D_M = [
  ['research', 'chainD'],
  ['research', 'depot3'],
  ['upgradeDepot', 21, 12],
  ['colliery', 19, 16],
  ['depot', 16, 16],
  ['depot', 13, 16],
  ['depot', 10, 16],
  ['depot', 8, 18],
  ['depot', 6, 20],
  ['depot', 5, 22],
  ['coppermine', 3, 22],
  ['winder', 6, 22],
  ['tesla', 21, 8],
  ['tesla', 22, 15],
  ['coppermine', 4, 22],
  ['winder', 6, 21],
  ...U(21, 8, 0, 0),
  ...U(22, 15, 1, 1),
  ['tesla', 22, 8],
  ...U(21, 8, 0),
  ...U(22, 15, 0, 0),
  ...U(22, 8, 1, 1, 0),
];

export const SOLID_M = [...OPEN_M, ...CHAIN_B_M, ...CHAIN_C_M, ...CHAIN_D_M];
