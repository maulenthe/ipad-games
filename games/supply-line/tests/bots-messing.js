// Bot build lists for map 2 "Messingküste" (SL-012). Not a test file itself.
// Own face 09.12. (harbour basin): HQ at (27,12) out on the mole (rows 11–14, columns 21–33) between two water arms.
// North quay row 8, south quay row 17; both routes meet at the neck (19,12), the shared tail runs on row 12 west to
// column 15 and round the west land. A tower on the mole edge (row 11 / 14) reaches its quay across the arm (3 tiles).

// Two crossbows on the mole, no supply chain at all.
export const PASSIVE_M = [
  ['crossbow', 27, 11],
  ['crossbow', 27, 14],
];

const U = (col, row, ...paths) => paths.map((p) => ['upgrade', col, row, p]);

// Opening: chain A next to the HQ, crossbows on both mole edges, two depots out to the neck, a lab.
export const OPEN_M = [
  ['sawmill', 30, 13],
  ['boltshop', 29, 14],
  ['crossbow', 27, 14],
  ['crossbow', 27, 11],
  ['sawmill', 31, 13],
  ['boltshop', 30, 14],
  ['crossbow', 28, 14],
  ['crossbow', 28, 11],
  ['lab', 30, 11],
  ['depot', 25, 13],
  ['depot', 22, 13],
  ['crossbow', 20, 12],
  ['crossbow', 20, 13],
  ['sawmill', 30, 12],
  ['boltshop', 29, 11],
  ['research', 'depot2'],
  ['research', 'chainB'],
  ['research', 'ammoEff'],
  ['research', 'doubleShift'],
  ['research', 'reserve'],
  ['crossbow', 20, 11],
  ['crossbow', 26, 14],
  ['sawmill', 31, 12],
  ['boltshop', 26, 13],
  ['crossbow', 25, 11],
  ['crossbow', 23, 14],
  ...U(20, 12, 1),
  ...U(20, 13, 1),
  ['upgradeDepot', 27, 12],
];

// Chain B at the neck: mine on the ore at the mole's root, colliery across the path, mortars on the mole – a mortar
// (range 5) in the middle of the mole reaches both quays.
export const CHAIN_B_M = [
  ['depot', 20, 14],
  ['mine', 21, 11],
  ['colliery', 18, 14],
  ['smelter', 23, 13],
  ['foundry', 24, 13],
  ['mortar', 24, 12],
  ['mortar', 23, 12],
  ...U(20, 12, 1),
  ...U(20, 13, 1),
  ['mine', 22, 11],
  ['colliery', 18, 15],
  ['smelter', 21, 14],
  ['foundry', 22, 14],
  ['mortar', 26, 12],
  ['mortar', 24, 11],
  ['research', 'masterwork'],
  ...U(24, 12, 0, 1),
  ...U(23, 12, 0, 1),
  ['crossbow', 29, 12],
  ['crossbow', 23, 11],
  ...U(27, 11, 1, 1),
  ...U(27, 14, 1, 1),
  ['mortar', 25, 12],
  ['crossbow', 26, 11],
  ['crossbow', 31, 14],
];

// Chain C: depots over the north arm and the quay to the oil in the north band. The flamers stand in the T of the
// junction (17,13)/(17,14): next to the tail (row 12 and column 15) and two tiles from the neck (column 19) – every
// enemy passes them. A third flamer in the corner of the north route (34,8).
export const CHAIN_C_M = [
  ['research', 'chainC'],
  ['upgradeDepot', 25, 13, 1], // Depot mit Weiche (09.12.): Arsenal for the flamers at the junction (Umschlag: classic lost W40)
  ['upgradeDepot', 20, 14],
  ['depot', 32, 11],
  ['depot', 32, 8],
  ['depot', 31, 6],
  ['pump', 31, 4],
  ['refinery', 30, 6],
  ['flamer', 17, 13],
  ['flamer', 17, 14],
  ['pump', 32, 4],
  ['refinery', 30, 7],
  ['upgrade', 17, 13, 1],
  ['upgrade', 17, 14, 1],
  ['flamer', 34, 8],
  ['flamer', 16, 14],
  ['upgrade', 17, 13, 1],
  ['upgrade', 17, 14, 1],
  ['upgrade', 17, 13, 0],
  ['upgrade', 17, 14, 0],
  ['crossbow', 33, 8],
  ['crossbow', 18, 16],
  ['upgrade', 34, 8, 1],
  ['upgrade', 16, 14, 1],
  ['upgrade', 34, 8, 1],
  ['upgrade', 16, 14, 1],
];

// Chain D: depots across the junction and through the west land to the copper field. The coal is short:
// one more colliery feeds the winders. Tesla coils west of the neck.
export const CHAIN_D_M = [
  ['research', 'chainD'],
  ['research', 'depot3'],
  ['colliery', 18, 13],
  ['depot', 18, 17],
  ['depot', 16, 18],
  ['depot', 13, 18],
  ['coppermine', 11, 18],
  ['winder', 13, 17],
  ['upgradeDepot', 20, 14],
  ['tesla', 18, 11],
  ['tesla', 18, 10],
  ['coppermine', 11, 19],
  ['winder', 13, 19],
  ...U(18, 11, 0, 0),
  ...U(18, 10, 1, 1),
  ['tesla', 17, 15],
  ...U(18, 11, 0),
  ...U(18, 10, 0, 0),
  ...U(17, 15, 1, 1, 0),
];

export const SOLID_M = [...OPEN_M, ...CHAIN_B_M, ...CHAIN_C_M, ...CHAIN_D_M];
