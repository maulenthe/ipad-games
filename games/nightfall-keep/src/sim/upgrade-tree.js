// The upgrade tree of one building: both paths with level 2 and 3, what each step costs, what it changes and why it is closed.
import { CONFIG } from '../config.js';
import { buildingDef, maxHpOf, refitCostOf, upgradeOptions } from './rules.js';
import { lineMates, lineReason } from './wall-line.js';

const troop = CONFIG.troops;
const percent = (v) => Math.round(v * 100);
// [field, label, value of the base building when the field is missing, display transform]
const FIELDS = [
  ['income', 'Gold/Morgen', 0],
  ['damage', 'Schaden', 0],
  ['range', 'Reichweite', 0],
  ['interval', 'Takt in s', 0],
  ['splash', 'Fläche', 0],
  ['pierceTargets', 'Durchschlag', 0],
  ['burn', 'Brand/s', 0],
  ['slow', 'Frost %', 0, percent],
  ['food', 'Nahrung', 0],
  ['heal', 'Heilung/s', 0],
  ['thorns', 'Stacheln', 0],
  ['guardDamage', 'Truppen-Bonus', 0],
  ['blastRadius', 'Glut-Radius', 0],
  ['charges', 'Ladungen', 0],
  ['troopCap', 'Truppen', troop.capPerBarracks],
  ['troopHp', 'Truppen-LP', troop.hp],
  ['troopDamage', 'Truppen-Schaden', troop.damage],
  ['troopReach', 'Truppen-Reichweite', troop.reach],
  ['antiHeavy', '× gegen Reiter', 1],
  ['upgradeFactor', 'Rabatt %', 1, (v) => percent(1 - v)],
  ['wallCostFactor', 'Sperren billiger %', 1, (v) => percent(1 - v)],
  ['wallHpFactor', 'Mauer-LP +%', 1, (v) => percent(v - 1)],
  ['castleHpFactor', 'Burg-LP +%', 1, (v) => percent(v - 1)],
];

/** What changes from one stage to another: [{ label, from, to }], hit points last. */
export function upgradeDelta(state, type, from, to) {
  const a = buildingDef(type, from.level, from.path);
  const b = buildingDef(type, to.level, to.path);
  const lines = [];
  for (const [field, label, base, show = (v) => v] of FIELDS) {
    const before = show(a[field] ?? base), after = show(b[field] ?? base);
    if (before !== after) lines.push({ label, from: before, to: after });
  }
  const hpBefore = maxHpOf(state, type, from.level, from.path), hpAfter = maxHpOf(state, type, to.level, to.path);
  if (hpBefore !== hpAfter) lines.push({ label: 'LP', from: hpBefore, to: hpAfter });
  return lines;
}

/**
 * One column per path, one node per level (2 and 3). Status:
 * 'done' (reached), 'buy' (next upgrade), 'refit' (other path at the reached level), 'locked' (with reason).
 * `delta` compares a buyable node with the building now, every other node with the step before it on its path.
 */
export function upgradeTree(state, building) {
  const offers = upgradeOptions(state, building);
  const { type, level: now } = building;
  return Object.keys(CONFIG.upgrades[type]).map((path) => {
    const mine = building.path === path;
    const nodes = [2, 3].map((level) => {
      const def = buildingDef(type, level, path);
      const before = { level: level - 1, path: level > 2 ? path : null };
      const node = { level, def, status: 'locked', cost: 0, reason: '', delta: null };
      const offer = offers.find(o => o.path === path && o.level === level);
      if (mine && level <= now) node.status = 'done';
      else if (offer) Object.assign(node, { status: 'buy', cost: offer.cost });
      else if (!mine && now >= 2 && level === now && !building.ruined) {
        Object.assign(node, { status: 'refit', cost: refitCostOf(building, path) });
      } else {
        node.reason = building.ruined ? 'Erst wiederaufbauen'
          : !mine && building.path ? 'Erst umrüsten'
            : 'Erst Stufe ' + (level - 1);
      }
      const from = node.status === 'buy' || node.status === 'refit' ? building : before;
      node.delta = upgradeDelta(state, type, from, { level, path });
      return node;
    });
    return { path, name: buildingDef(type, 2, path).name, chosen: mine, nodes };
  });
}

/**
 * QA 15.12.: the price of the cheapest next stage of this building, or null when there is none to buy now:
 * by day, intact, below level 3, not a wall (walls grow as a line). The map shows "▲ price" when the gold fits.
 */
export function upgradePrice(state, slot) {
  const b = slot.building;
  if (state.phase !== 'day' || !b || b.ruined || b.level >= 3 || CONFIG.buildings[b.type].slot === 'wall') return null;
  if (lineReason(state, slot)) return null;
  const offers = upgradeOptions(state, b);
  if (!offers.length) return null;
  return Math.min(...offers.map(o => o.cost)) * lineMates(state, slot).length;
}

/** Can the player buy the next stage of this building now? */
export function upgradeReady(state, slot) {
  const price = upgradePrice(state, slot);
  return price !== null && state.gold >= price;
}
