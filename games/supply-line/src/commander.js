// Kommandant (v1.1, VISION §0.3): view model of the talent tree for the menu. Pure (no DOM): ui.js draws it.
// Every node shows its effect as a before → after number, computed with the same rules the match uses.
import { CONFIG } from './config.js';
import { level } from './sim/difficulty.js';
import {
  talentMul, talentAdd, hasTalent, buildCost, upgradeCost, refundRate, talentPoints, spentPoints, nodeState, nodeInfo,
} from './sim/talents.js';

const B = CONFIG.buildings;
const bow = B.crossbow;

// [label, value(state with talents), unit, decimals] – one row per node (Vorher/Nachher).
const ROWS = {
  quickCarriers: ['Träger', (s) => CONFIG.logistics.carrierSpeed * talentMul(s, 'carrierSpeed'), 'Felder/s', 1],
  wideNet: ['Netzradius HQ', (s) => B.hq.depot.radius + talentAdd(s, 'radius'), 'Felder', 1],
  fullTowers: ['Neue Armbrust', (s) => (hasTalent(s, 'fullTowers') ? bow.inCap.bolts : 0), 'Bolzen', 0],
  bigHub: ['Durchsatz HQ', (s) => B.hq.depot.throughput * talentMul(s, 'throughput'), 'Güter/s', 1],
  fieldRail: ['Güter je Fahrt', (s) => talentMul(s, 'carry'), '', 0],
  startGold: ['Startgold', (s) => level('normal').gold + talentAdd(s, 'gold'), 'Gold', 0],
  goodTools: ['Fabrik-Tempo', (s) => 100 * talentMul(s, 'speed'), '%', 0],
  cheapRaw: ['Sägewerk', (s) => buildCost(s, 'sawmill'), 'Gold', 0],
  fieldLab: ['FP je Bolzen', (s) => B.lab.lab.fp.bolts * talentMul(s, 'fp'), 'FP', 1],
  fullRefund: ['Abriss', (s) => 100 * refundRate(s), '%', 0],
  drill: ['Armbrust-Schaden', (s) => bow.tower.damage * talentMul(s, 'damage'), '', 2],
  bigMags: ['Armbrust-Lager', (s) => Math.round(bow.inCap.bolts * talentMul(s, 'cap')), 'Bolzen', 0],
  sharpEyes: ['Armbrust-Reichweite', (s) => bow.tower.range + talentAdd(s, 'range'), 'Felder', 1],
  cheapUpgrade: [`${bow.paths[0].name} I`, (s) => upgradeCost(s, bow.paths[0].tiers[0].cost), 'Gold', 0],
  spareMag: ['Schuss ohne Nachschub', (s) => talentAdd(s, 'shots'), 'je Welle', 0],
};

const NUM = [0, 1, 2].map((d) => new Intl.NumberFormat('de-DE', { maximumFractionDigits: d }));

/** „6 → 6,9 Felder/s“ for node id (the node alone against no talent). */
export function nodeDelta(id) {
  const r = ROWS[id];
  if (!r) return null;
  const [label, value, unit, dec] = r;
  const before = value({ talents: {} });
  const after = value({ talents: { [id]: true } });
  const u = unit ? ` ${unit}` : '';
  return { label, before, after, text: `${NUM[dec].format(before)} → ${NUM[dec].format(after)}${u}` };
}

/**
 * Model of the commander screen. stars = meta.stars, sel = meta.talents (cleaned).
 * { points, spent, free, branches: [{ id, name, icon, spent, nodes: [{ id, name, desc, cost, state, delta, need }] }] }
 * need: what is missing for a 'poor' or 'locked' node („Dir fehlen 2 TP“, „Wähle zuerst …“).
 */
export function commanderModel(stars, sel) {
  const points = talentPoints(stars);
  const spent = spentPoints(sel);
  return {
    points,
    spent,
    free: points - spent,
    branches: CONFIG.commander.branches.map((br) => ({
      id: br.id,
      name: br.name,
      icon: br.icon,
      spent: br.nodes.reduce((n, id) => n + (sel?.[id] ? nodeInfo(id).cost : 0), 0),
      nodes: br.nodes.map((id, i) => {
        const n = CONFIG.commander.nodes[id];
        const cost = nodeInfo(id).cost;
        const state = nodeState(sel, points, id);
        const need = state === 'poor' ? `Dir fehlen ${spent + cost - points} TP.`
          : state === 'locked' ? `Wähle zuerst „${CONFIG.commander.nodes[br.nodes[i - 1]].name}“.` : '';
        return { id, name: n.name, desc: n.desc, cost, state, delta: nodeDelta(id), need };
      }),
    })),
  };
}
