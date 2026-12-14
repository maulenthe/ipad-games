// Balance tool (Lieferungen Kapitel II/III, 05.12.): main bot per map without a delivery and with each neighbour's
// delivery at 3 stars, plus the passive bot with the strongest one. Prints ♥ (L = lost at wave).
// Usage: node tests/supply-margins.mjs [map,map…]
import { playBot, SOLID, LAB_K, masterTier } from './helpers.js';
import { BOTH_E, PASSIVE_E as PASSIVE_EK } from './bots-eisen.js';
import { FLAK_F, PASSIVE_F } from './bots-frost.js';
import { BRIDGE_E, PASSIVE_E } from './bots-eis.js';
import { ICE_G, PASSIVE_G } from './bots-glacier.js';
import { ALL_H, PASSIVE_H } from './bots-hafen.js';
import { BRIDGE_P, PASSIVE_P } from './bots-polar.js';
import { LINK_V, PASSIVE_V } from './bots-vor.js';
import { EAST_N, PASSIVE_N } from './bots-nord.js';
import { MAIN_A, PASSIVE_A } from './bots-ausg.js';
import { ACID_S } from './bots-salz.js';
import { frontNeighbours } from '../src/sim/front.js';
import { FOOT_P } from './bots-berg.js';

const c = (mapId, extra = {}) => ({ mapId, rules: 'campaign', spend: true, ...extra });
// [map, main orders, opts, passive orders]
export const SUPPLY_ROWS = [
  ['eisenkessel', BOTH_E, c('eisenkessel'), PASSIVE_EK],
  ['bergpass', FOOT_P, c('bergpass', { grow: true, cap: { depot: 4 } }), []], // late waves need the gold spent (09.12.)
  ['salzkueste', ACID_S, c('salzkueste', { grow: true }), []],
  ['ausgeschoepft', MAIN_A, c('ausgeschoepft', { retire: true, cap: { sawmill: 4 }, spend: 'surplus' }), PASSIVE_A], // as the main bot (lesson-margins)
  ['vorposten', LINK_V, c('vorposten', { spend: 'mixed' }), PASSIVE_V],
  ['hafenfestung', ALL_H, c('hafenfestung'), PASSIVE_H],
  ['frostsee', FLAK_F, c('frostsee', { grow: true }), PASSIVE_F], // late waves need the gold spent (09.12.)
  ['eisgang', BRIDGE_E, c('eisgang', { grow: true }), PASSIVE_E], // QA 14.12.: late waves need the saved gold (grow)
  ['gletscher', ICE_G, c('gletscher'), PASSIVE_G],
  // Meisterstufe (12.12.): a player with tier 3 on the hard line (lateHp 1.3).
  ['nordlager', EAST_N, c('nordlager', { retire: true, tierCap: 2, each: masterTier(0) }), PASSIVE_N],
  ['polarnacht', BRIDGE_P, c('polarnacht'), PASSIVE_P],
];

if (import.meta.url === `file://${process.argv[1]}`) {
  const only = process.argv[2]?.split(',');
  const cell = (s) => (s.phase === 'won' ? String(s.lives) : `L${s.wave}`);
  for (const [map, orders, opts, passive] of SUPPLY_ROWS) {
    if (only && !only.includes(map)) continue;
    const row = [`ohne ${cell(playBot(orders, opts))}`];
    for (const f of frontNeighbours(map)) {
      row.push(`${f} ${cell(playBot(orders, { ...opts, supply: [f, 3] }))}/${cell(playBot(passive, { mapId: map, rules: 'campaign', supply: [f, 3] }))}`);
    }
    console.log(map.padEnd(14), row.join('  '));
  }
}
