// Messung (SL-Lead 16.12., QA-Spaß 16.12. „Flieger sind keine Entscheidung“): Kohlental mit Luftweg (Spalte 19, ab der
// Karte nach Welle 9 seit 17.12.). LAB_K ignoriert die Linie, LAB_K_AIR baut Depot + 3 Armbrüste mit „Langer Lauf“ daran.
// node tests/kohlen-air-try.mjs [column] – column overrides the air route (e.g. 17) for a comparison
import { CONFIG } from '../src/config.js';
const c0 = process.argv[2];
if (c0) CONFIG.maps.kohlental.airway = [[Number(c0), -1], [Number(c0), 20], [40, 20]];
const { playBot, LAB_K, LAB_K_AIR, PASSIVE } = await import('./helpers.js');
for (const difficulty of ['easy', 'normal', 'iron']) {
  const row = [];
  for (const [name, bot] of [['blind', LAB_K], ['air', LAB_K_AIR]]) {
    for (const spend of [true, 'mixed', false]) {
      const r = playBot(bot, { mapId: 'kohlental', rules: 'campaign', difficulty, spend });
      row.push(`${name}/${spend}: ${r.phase === 'won' ? `${r.lives} ♥` : `L${r.wave}`} (Flieger −${r.stats.livesBy?.flyer ?? 0})`);
    }
  }
  const p = playBot(PASSIVE, { mapId: 'kohlental', rules: 'campaign', difficulty });
  console.log(difficulty, row.join(' · '), `· passiv ${p.phase} W${p.wave}`);
}
