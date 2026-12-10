// D6 review: compare a passive opening, a west-bank network and two bridge networks.
import { playBot } from './helpers.js';
import { PASSIVE_R, WEST_R, BRIDGE_R } from './bots-rost.js';
const omit = [['depot', 23, 16], ['mortar', 25, 17], ['crossbow', 24, 17], ['mortar', 26, 16]];
const lean = BRIDGE_R.filter(order => !omit.some(item => item.every((value, i) => order[i] === value)));
for (const difficulty of ['easy', 'normal', 'iron']) for (const seed of [1, 7, 17]) for (const [name, orders, spend] of [['passive', PASSIVE_R, false], ['west', WEST_R, true],
  ['bridge', BRIDGE_R, true], ['four-depots', lean, true]]) {
  const waves = [];
  const s = playBot(orders, { mapId: 'rostfluss', rules: 'campaign', difficulty, spend, seed,
    onWave: state => waves.push({ wave: state.wave, lives: state.lives, gold: Math.round(state.gold),
      depots: state.buildings.filter(building => building.type === 'depot').length }) });
  console.log(JSON.stringify({ difficulty, seed, name, phase: s.phase, wave: s.wave, lives: s.lives, seconds: Math.round(s.time),
    depots: s.buildings.filter(building => building.type === 'depot').length, challengeBroken: s.challenge.broken,
    ...(!process.argv.includes('--summary') ? { waves } : {}) }));
}
