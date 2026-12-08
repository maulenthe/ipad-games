// Bot build lists for map 10 "Hafenfestung" (SL-057). Not a test file itself.
// Coordinates: lanes every 3 rows (north 1/4/7, middle 10/13/16, south 19/22/25), enemies enter in the west and leave
// in the east. HQ at (19,11) between the middle lanes 10 and 13. Free building rows: 8–9 (north + middle), 11–12 and
// 14–15 (middle), 17–18 (middle + south, needs a depot). Forest at the HQ: (15–16,11–12) and (23–24,11–12).
// Ore (19–20,5–6) between the north lanes, coal (19–20,20–21) between the south lanes.

// Two crossbows next to the HQ, no supply chain at all.
export const PASSIVE_H = [['crossbow', 19, 9], ['crossbow', 20, 14]];

// Chain A at the HQ, a crossbow for north + middle (row 9), one for the middle (row 14), a depot and crossbows south.
const OPENING = [
  ['sawmill', 16, 12], ['boltshop', 18, 12], ['crossbow', 19, 9], ['depot', 19, 15], ['crossbow', 20, 17],
  ['sawmill', 23, 11], ['boltshop', 21, 12], ['crossbow', 21, 9], ['crossbow', 18, 17],
  ['sawmill', 16, 11], ['boltshop', 22, 12],
];

const RESEARCH = [['lab', 18, 14], ['research', 'depot2'], ['research', 'ammoEff'], ['research', 'doubleShift'], ['research', 'reserve']];

// The middle front only: chain A at the HQ, every crossbow on rows 11–14 between the middle lanes; nothing that reaches
// the north lane 7 or the south lane 19.
export const MIDDLE_H = [
  ['sawmill', 16, 12], ['boltshop', 18, 12], ['crossbow', 20, 14], ['crossbow', 17, 11],
  ['sawmill', 23, 11], ['boltshop', 21, 12], ['crossbow', 22, 11], ['crossbow', 21, 14],
  ['sawmill', 16, 11], ['boltshop', 22, 12], ['crossbow', 19, 14], ['crossbow', 18, 11],
  ...RESEARCH, ['crossbow', 22, 14], ['crossbow', 17, 14], ['crossbow', 21, 11]];

// All three fronts: crossbows for every front, then chain B (ore north, coal south) with mortars, research, more towers.
export const ALL_H = [...OPENING,
  ['crossbow', 20, 14], ['depot', 20, 8], ['crossbow', 18, 8], ['depot', 19, 18], ['crossbow', 21, 18], ['crossbow', 22, 9],
  ['mine', 20, 6], ['colliery', 19, 20], ['smelter', 17, 9], ['foundry', 22, 14],
  ['mortar', 22, 11], ['mortar', 17, 18],
  ...RESEARCH,
  ['upgradeDepot', 19, 11], ['mine', 20, 5], ['colliery', 20, 20], ['upgradeDepot', 19, 15], ['upgradeDepot', 20, 8],
  ['smelter', 21, 8], ['mortar', 17, 12], ['crossbow', 21, 17], ['crossbow', 19, 8], ['crossbow', 17, 14]];

// Challenge "no gate loses more than 2 ♥": the south first (depot and crossbow), chain B, a mortar for every front.
export const FORT_H = [...OPENING,
  ['depot', 19, 18], ['crossbow', 21, 18], ['depot', 20, 8], ['mine', 20, 6], ['colliery', 19, 20], ['smelter', 17, 9],
  ['foundry', 22, 14], ['mortar', 17, 18], ['mortar', 22, 11], ['mortar', 18, 8],
  ...RESEARCH,
  ['upgradeDepot', 19, 11], ['crossbow', 20, 14], ['mine', 20, 5], ['colliery', 20, 20], ['upgradeDepot', 19, 15],
  ['upgradeDepot', 20, 8], ['smelter', 21, 8], ['mortar', 17, 12], ['crossbow', 22, 9],

  ['mortar', 21, 14], ['crossbow', 21, 17], ['crossbow', 19, 8]];

// ALL_H without the extra towers for the south front: still wins, but the south gate loses too much.
const without = (list, rm) => list.filter((o) => !rm.some((r) => r[0] === o[0] && r[1] === o[1] && r[2] === o[2]));
export const THIN_SOUTH_H = without(ALL_H, [['mortar', 17, 18], ['crossbow', 21, 18], ['crossbow', 21, 17]]);

// Chain E in the finale (04.12.): the late towers of ALL_H go into acid instead – salt at the harbour canal (one depot
// west of the south depot), coal from the south, acid sprayers between the two paths of the south and the north front.
export const ACID_H = [...ALL_H.slice(0, ALL_H.length - 4),
  ['depot', 16, 15], ['saline', 14, 17], ['colliery', 19, 21], ['acidworks', 15, 17],
  ['acidSprayer', 18, 20], ['acidSprayer', 18, 6], ['acidSprayer', 21, 20]];

// Probe „Sturm auf ein Tor“ (QA-Spaß 08.12.): a player who reads the preview. In the build phase before a wave with a
// storm group (5th field = front) it builds two towers at that front – a mortar, else a crossbow – from its spare gold.
// Spots on the free rows next to each front (north 2–3/5–6/8, middle 11–12/14–15, south 17–18/20–21), first fit wins.
const STORM_SPOTS = [
  [[18, 6], [22, 6], [17, 3], [22, 3], [16, 8], [23, 8], [18, 3], [21, 6]],
  [[16, 14], [23, 14], [24, 15], [15, 15], [20, 12], [24, 9]],
  [[22, 20], [17, 20], [18, 21], [21, 21], [23, 18], [16, 18], [22, 21]],
];
export function stormReact(waveGroups, applyAction, per = 2) {
  const seen = new WeakMap(); // per match: one function may serve several bot runs (tests/lesson-margins.mjs)
  return (s) => {
    if (s.phase !== 'build') return;
    if (!seen.has(s)) seen.set(s, new Set());
    const done = seen.get(s);
    for (const g of waveGroups(s.wave + 1, s)) {
      if (g.front == null) continue;
      for (let k = 0; k < per; k++) {
        const key = `${s.wave + 1}:${g.front}:${k}`;
        if (done.has(key)) continue;
        const ok = STORM_SPOTS[g.front].some(([col, row]) => ['mortar', 'crossbow'].some((building) =>
          applyAction(s, { type: 'build', building, col, row }).ok));
        if (ok) done.add(key);
      }
    }
  };
}
