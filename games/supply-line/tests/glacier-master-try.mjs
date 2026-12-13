// Measurement (SL-Lead 13.12., Kurs 2 „Karten tiefer“): Meisterstufe am Gletscher. Without it the main bot loses no ♥
// from W10 to W21 and ends with ~1.200 gold idle. Rows: tier 3 (hard / wide line), research but no tier 3, the strip
// bot with tier 3, no flak, Leicht/Eisern. Usage: node tests/glacier-master-try.mjs [lateHp] [seed]
import { CONFIG } from '../src/config.js';
import { playBot, masterTier } from './helpers.js';
import { applyAction } from '../src/sim/actions.js';
import { checkTowerUpgrade, tiersOf } from '../src/sim/towers.js';
import { ICE_G, VALLEY_G, CORNER_G, PASSIVE_G } from './bots-glacier.js';

const c = CONFIG.maps.gletscher.campaign;
const hp = +(process.argv[2] ?? c.hpRamp[2]);
const seed = +(process.argv[3] ?? 1);
c.hpRamp = [c.hpRamp[0], c.hpRamp[1], hp];
if (!c.tech.includes('masterwork')) c.tech.push('masterwork');
// The bot researches the Meisterstufe right after ammo efficiency (it needs it), as on Nordlager and Polarnacht.
const M = (orders) => orders.flatMap((o) => (o[0] === 'research' && o[1] === 'ammoEff' ? [o, ['research', 'masterwork']] : [o]));
// Tier 3 for the given tower types first, on whichever path stands at tier 2 (one per call).
const t3 = (types) => (s) => {
  if (!s.tech.masterwork) return;
  for (const type of types) for (const b of s.buildings) {
    if (b.type !== type) continue;
    const t = tiersOf(b);
    for (const path of [0, 1]) if (t[path] === 2 && t[1 - path] < 3 && checkTowerUpgrade(s, b, path).ok) { applyAction(s, { type: 'upgradeTower', id: b.id, path }); return; }
  }
};
const noAir = new Set(['gaswell', 'flakworks', 'flak']);
const base = { mapId: 'gletscher', rules: 'campaign', spend: true, retire: true, tierCap: 2, seed };
const rows = [
  ['ice t3 hard', M(ICE_G), { each: masterTier(0) }],
  ['ice t3 wide', M(ICE_G), { each: masterTier(1) }],
  ['ice flak t3', M(ICE_G), { each: t3(['flak', 'mortar', 'crossbow']) }],
  ['ice bow t3', M(ICE_G), { each: t3(['crossbow', 'mortar', 'flak']) }],
  ['save flak', M(ICE_G), { spend: false, each: t3(['flak']) }],
  ['save none', M(ICE_G), { spend: false }],
  ['ice idle', M(ICE_G), {}],
  ['ice old', M(ICE_G), { retire: false, tierCap: undefined }],
  ['strip t3', M(VALLEY_G), { each: masterTier(0) }],
  ['noflak t3', M(ICE_G).filter((s) => !noAir.has(s[0])), { each: masterTier(0) }],
  ['corner t3', M(CORNER_G), { each: masterTier(0) }],
  ['easy t3', M(ICE_G), { each: masterTier(0), difficulty: 'easy' }],
  ['easy idle', M(ICE_G), { difficulty: 'easy' }],
  ['iron t3', M(ICE_G), { each: masterTier(0), difficulty: 'iron' }],
  ['passive', PASSIVE_G, {}],
];
for (const [label, orders, opts] of rows) {
  const trace = [];
  const s = playBot(orders, { ...base, ...opts, onWave: (st) => trace.push(st.lives) });
  const res = s.phase === 'won' ? `${s.lives}♥` : `L${s.wave}`;
  const t3 = s.buildings.filter((b) => b.ups && Math.max(...b.ups) >= 3).length;
  console.log(`${hp} s${seed} ${label.padEnd(12)} ${res.padStart(4)} ${(s.time / 60).toFixed(0)}min gold ${String(Math.round(s.gold)).padStart(5)} t3 ${t3} | ${trace.slice(8).join(' ')}`);
}
