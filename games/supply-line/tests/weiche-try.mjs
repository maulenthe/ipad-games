// Measurement (SL-Lead 09.12., Depot mit Weiche, rollout): a map's bots with and without the Weiche.
// Usage: node tests/weiche-try.mjs salzkueste|bergpass [lateHp=0.8 …]   Env NO3=1: the ways stop at stage II.
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
const [mapId, ...sets] = process.argv.slice(2);
const bots = {
  salzkueste: async () => { const m = await import('./bots-salz.js'); return { ACID_S: m.ACID_S, BOWS_S: m.BOWS_S }; },
  bergpass: async () => { const m = await import('./bots-berg.js'); return { FOOT_P: m.FOOT_P, KEHREN_P: m.KEHREN_P, VALLEY_P: m.VALLEY_P }; },
};
const plans = await bots[mapId]();
const opts = { salzkueste: { grow: true }, bergpass: { grow: true, cap: { depot: 4 } } }[mapId];
const camp = CONFIG.maps[mapId].campaign;
for (const kv of sets) { const [k, v] = kv.split('='); if (k === 'lateHp') camp.hpRamp[2] = Number(v); else camp[k] = Number(v); } // lateHp is folded into hpRamp
const base = CONFIG.depotBranches;
if (process.env.NO3) for (const w of CONFIG.buildings.depot.branches) w.tiers[1].tech = 'depot3'; // Env NO3=1: ways stop at stage II in the campaign
for (const ways of [[], base]) {
  CONFIG.depotBranches = ways.length ? [...ways, mapId] : [];
  const line = Object.entries(plans).map(([name, plan]) => {
    const s = playBot(plan, { mapId, rules: 'campaign', difficulty: 'normal', spend: true, ...opts });
    const lv = s.buildings.filter((b) => b.type === 'depot').map((b) => `${b.level ?? 1}${b.branch == null ? '' : 'UA'[b.branch]}`).join('');
    return `${name} ${s.phase === 'won' ? 'won' : `lost W${s.wave}`} ${s.lives} ♥ ${(s.time / 60).toFixed(1)}m [${lv}]`;
  });
  console.log(`${ways.length ? 'Weiche' : 'ohne  '} · ${line.join(' · ')}`);
}
