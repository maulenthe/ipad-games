// Repeatable outside review: compare the linked plan with and without saboteurs.
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { LINK_V } from './bots-vor.js';

const map = CONFIG.maps.vorposten;
const originalWaves = map.campaign.waves;
try {
  for (const seed of [1, 2, 3, 4, 5]) {
    for (const saboteurs of [true, false]) {
      map.campaign.waves = saboteurs ? originalWaves : originalWaves.map((wave) => (
        wave.add ? { ...wave, add: wave.add.filter(([type]) => type !== 'saboteur') } : wave
      ));
      const result = playBot(LINK_V, { mapId: 'vorposten', rules: 'campaign', difficulty: 'normal', spend: 'mixed', seed });
      console.log(JSON.stringify({ seed, saboteurs, phase: result.phase, wave: result.wave, lives: result.lives,
        minutes: Number((result.time / 60).toFixed(1)), cuts: result.stats.cuts ?? 0 }));
    }
  }
} finally {
  map.campaign.waves = originalWaves;
}
