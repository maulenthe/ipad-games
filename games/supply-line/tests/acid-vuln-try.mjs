// Measurement (SL-Lead 12.12., Probe „Säure zersetzt“ auf Salzküste): bots with acidVuln on, late HP and vuln as arguments.
// Usage: node tests/acid-vuln-try.mjs [lateHp] [acidVuln] [hp] [seed]
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { BOWS_S, WEST_S, ACID_S } from './bots-salz.js';
const [lateHp, vuln, hp, seed = 1] = process.argv.slice(2).map(Number);
const c = CONFIG.maps.salzkueste.campaign;
if (lateHp) c.hpRamp = [c.hpRamp[0], c.hpRamp[1], lateHp];
if (hp) c.hp = hp;
if (vuln >= 0) CONFIG.combat.acidVuln = vuln;
const row = (n, plan, o) => { const s = playBot(plan, { mapId: 'salzkueste', rules: 'campaign', spend: true, seed, ...o }); return `${n} ${s.phase === 'won' ? `${s.lives} ♥` : `L${s.wave}`}`; };
console.log(`lateHp ${c.hpRamp[2]} vuln ${CONFIG.combat.acidVuln} hp ${c.hp} s${seed}:`, [
  row('ACID grow', ACID_S, { grow: true }), row('ACID easy', ACID_S, { grow: true, difficulty: 'easy' }), row('ACID fest', ACID_S, {}),
  row('BOWS grow', BOWS_S, { grow: true }), row('WEST grow', WEST_S, { grow: true }), row('BOWS', BOWS_S, {}), row('WEST', WEST_S, {}),
].join(' · '));
