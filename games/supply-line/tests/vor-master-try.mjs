// Measurement (SL-Lead 12.12., Kurs (2) „Karten länger und tiefer“ on Vorposten): Meisterstufe as the gold sink of the
// late waves (as on Nordlager). Sets campaign.tech + masterwork and the late HP, adds the research at the end of the list.
// Usage: node tests/vor-master-try.mjs [lateHp] [difficulty]
import { CONFIG } from '../src/config.js';
import { playBot, masterTier } from './helpers.js';
import { LINK_V, SPLIT_F, LEAN_V, PASSIVE_V } from './bots-vor.js';

const c = CONFIG.maps.vorposten.campaign;
const hp = +(process.argv[2] ?? c.hpRamp[2]);
const difficulty = process.argv[3] ?? 'normal';
c.hpRamp = [c.hpRamp[0], c.hpRamp[1], hp];
if (!c.tech.includes('masterwork')) c.tech.push('masterwork');
const withMaster = (orders) => [...orders, ['research', 'masterwork']]; // last: earlier it stalls the build list
const noMaster = (orders) => orders.filter((o) => o[1] !== 'masterwork');
const base = { mapId: 'vorposten', rules: 'campaign', difficulty };
const rows = [
  ['link mixed', withMaster(LINK_V), { spend: 'mixed' }],
  ['link none', noMaster(LINK_V), { spend: 'mixed' }],
  ['split mixed', withMaster(SPLIT_F), { spend: 'mixed' }],
  ['split none', noMaster(SPLIT_F), { spend: 'mixed' }],
  ['lean mixed', withMaster(LEAN_V), { spend: 'mixed', cap: { depot: 4 } }],
  ['passive', PASSIVE_V, { spend: true }],
];
for (const [label, orders, opts] of rows) {
  const trace = [];
  const s = playBot(orders, { ...base, ...opts, onWave: (st) => trace.push(st.lives) });
  const res = s.phase === 'won' ? `${s.lives}♥` : `L${s.wave}`;
  const t3 = s.buildings.filter((b) => b.ups && Math.max(...b.ups) >= 3).length;
  console.log(`${hp} ${difficulty} ${label.padEnd(11)} ${res.padStart(4)} ${(s.time / 60).toFixed(0)}min gold ${Math.round(s.gold)} t3 ${t3} | ${trace.slice(12).join(' ')}`);
}
