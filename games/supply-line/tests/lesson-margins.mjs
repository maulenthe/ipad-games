// Balance tool (SL-Lead 05.12.): does every map lesson still decide the match with ranks + Verbund?
// Runs the main bot and its lesson alternative per map for several seeds and prints ♥ (L = lost at wave).
// Usage: node tests/lesson-margins.mjs [seeds=1,2,3] [map,map…]
// Overrides for experiments via env: BOND_PER=0.04 RANKS=20,50,100 VET_DMG=0.1
import { CONFIG } from '../src/config.js';
import { playBot, SOLID, LAB_K, LAB_K_AIR, masterTier } from './helpers.js';
import { OPEN_M, CHAIN_B_M } from './bots-messing.js';
import { CROSSBOWS_K, TESLA_K } from './bots-kupfer.js';
import { WEST_R, BRIDGE_R } from './bots-rost.js';
import { NORTH_E, BOTH_E, LEAN_E } from './bots-eisen.js';
import { CROSS_F, FLAK_F } from './bots-frost.js';
import { ICE_E, BRIDGE_E, CORNER_E } from './bots-eis.js';
import { ICE_G, VALLEY_G } from './bots-glacier.js';
import { MIDDLE_H, ALL_H, stormReact } from './bots-hafen.js';
import { waveGroups } from '../src/sim/waves.js';
import { applyAction } from '../src/sim/actions.js';
import { BRIDGE_P, SINGLE_P, CORNER_P } from './bots-polar.js';
import { SPLIT_F, LINK_V } from './bots-vor.js';
import { EAST_N, LINK_N, CORNER_N } from './bots-nord.js';
import { MAIN_A, worksFrom } from './bots-ausg.js';
import { ACID_S, BOWS_S } from './bots-salz.js';
import { FOOT_P, KEHREN_P } from './bots-berg.js';

if (process.env.BOND_PER) CONFIG.bonds.per = Number(process.env.BOND_PER);
if (process.env.RANKS) CONFIG.veterans.ranks = process.env.RANKS.split(',').map(Number);
if (process.env.VET_DMG) CONFIG.veterans.damage = Number(process.env.VET_DMG);

const noAir = new Set(['gaswell', 'flakworks', 'flak']);
// A bot without chain F: no gas well, flak works, flak – and no upgrade of a flak it never built.
const bare = (orders) => {
  const gone = new Set(orders.filter((o) => o[0] === 'flak').map((o) => `${o[1]},${o[2]}`));
  return orders.filter((o) => !noAir.has(o[0]) && !(o[0] === 'upgrade' && gone.has(`${o[1]},${o[2]}`)));
};
const c = (mapId, extra = {}) => ({ mapId, rules: 'campaign', spend: true, ...extra });
const NORD_T3 = { retire: true, tierCap: 2, each: masterTier(0) };
// [map, label, orders, opts] – the first row of a map is its main bot, the others are the lesson alternatives.
export const ROWS = [
  // QA-Spaß 16.12.: the main bot of Kohlental covers the air route (LAB_K_AIR), „lab“ ignores it.
  ['kohlental', 'air', LAB_K_AIR, c('kohlental')], ['kohlental', 'lab', LAB_K, c('kohlental')], ['kohlental', 'solid', SOLID, c('kohlental')],
  ['messingkueste', 'B', [...OPEN_M, ...CHAIN_B_M], c('messingkueste')], ['messingkueste', 'bows', OPEN_M, c('messingkueste')],
  ['kupferschlucht', 'tesla', TESLA_K, c('kupferschlucht')], ['kupferschlucht', 'bows', CROSSBOWS_K, c('kupferschlucht')],
  ['rostfluss', 'bridge', BRIDGE_R, c('rostfluss')], ['rostfluss', 'west', WEST_R, c('rostfluss')],
  ['eisenkessel', 'both', BOTH_E, c('eisenkessel')], ['eisenkessel', 'north', NORTH_E, c('eisenkessel')], ['eisenkessel', 'lean', LEAN_E, c('eisenkessel')],
  // Karten länger und tiefer (09.12.): the late waves of maps 6 and 7 need the spare gold spent (grow, tests/late-c2.mjs).
  ['bergpass', 'fuß', FOOT_P, c('bergpass', { grow: true, cap: { depot: 4 } })], ['bergpass', 'hang', KEHREN_P, c('bergpass', { grow: true, cap: { depot: 4 } })],
  ['salzkueste', 'acid', ACID_S, c('salzkueste', { grow: true })], ['salzkueste', 'bows', BOWS_S, c('salzkueste', { grow: true })],
  // Vorposten (Balance 15.12., lateHp 2.1): W19–W22 need the saved gold built (grow) – idle gold loses.
  ['vorposten', 'link', LINK_V, c('vorposten', { spend: 'mixed', grow: true })], ['vorposten', 'split', SPLIT_F, c('vorposten', { spend: 'mixed' })],
  ['hafenfestung', 'all', ALL_H, c('hafenfestung', { each: stormReact(waveGroups, applyAction) })], ['hafenfestung', 'middle', MIDDLE_H, c('hafenfestung')],
  ['frostsee', 'flak', FLAK_F, c('frostsee', { grow: true })], ['frostsee', 'bows', CROSS_F, c('frostsee')],
  // Eisgang (QA-Spaß 14.12., „die neuen Wellen fragen nichts“): W22–W26 need the saved gold in towers (grow).
  ['eisgang', 'bridge', BRIDGE_E, c('eisgang', { grow: true })], ['eisgang', 'noflak', bare(BRIDGE_E), c('eisgang', { grow: true })], ['eisgang', 'ice', ICE_E, c('eisgang', { grow: true })], ['eisgang', 'corner', CORNER_E, c('eisgang', { grow: true })],
  ['gletscher', 'ice', ICE_G, c('gletscher')], ['gletscher', 'valley', VALLEY_G, c('gletscher')],
  ['ausgeschoepft', 'main', MAIN_A, c('ausgeschoepft', { retire: true, cap: { sawmill: 4 }, spend: 'surplus', each: worksFrom(12) })], ['ausgeschoepft', 'noway', MAIN_A, c('ausgeschoepft', { retire: true, cap: { sawmill: 4 }, spend: 'surplus' })],
  // Nordlager (QA 12.12., lateHp 1.5): every row brings the lane to tier 3 on the hard line, as the card after W10 says.
  ['nordlager', 'east', EAST_N, c('nordlager', NORD_T3)], ['nordlager', 'link', LINK_N, c('nordlager', NORD_T3)], ['nordlager', 'noflak', bare(EAST_N), c('nordlager', NORD_T3)], ['nordlager', 'corner', CORNER_N, c('nordlager', NORD_T3)],
  ['polarnacht', 'bridge', BRIDGE_P, c('polarnacht')], ['polarnacht', 'single', SINGLE_P, c('polarnacht')], ['polarnacht', 'lanes', CORNER_P, c('polarnacht')],
];

if (import.meta.url === `file://${process.argv[1]}`) main();

function main() {
  const seeds = (process.argv[2] ?? '1,2,3').split(',').map(Number);
  const only = process.argv[3]?.split(',');
  const cell = (s) => (s.phase === 'won' ? String(s.lives) : `L${s.wave}`);
  for (const [map, label, orders, opts] of ROWS) {
    if (only && !only.includes(map)) continue;
    let mins = 0;
    const out = seeds.map((seed, i) => {
      try {
        const s = playBot(orders, { ...opts, seed });
        if (i === 0) mins = s.time / 60;
        return cell(s);
      } catch (e) { return `E(${e.message.slice(0, 30)})`; }
    });
    console.log(`${map.padEnd(15)} ${label.padEnd(7)} ${out.map((x) => x.padStart(4)).join(' ')}   ${mins.toFixed(1)} min`);
  }
}
