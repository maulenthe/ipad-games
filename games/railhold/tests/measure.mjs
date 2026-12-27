// Balance measurements for RELEASE.md (not a test): node games/railhold/tests/measure.mjs [seeds]
// Comparisons between variants need 64 seeds; 32 scatter by about ±3 wins (docs/RELEASE_CHECK.md).
import { play } from './bots.js';

const n = Number(process.argv[2] || 64);
const games = (bot, opt) => Array.from({ length: n }, (_, i) => play(bot, (i + 1) * 7919, undefined, undefined, opt));
const won = (l) => l.filter((s) => s.phase === 'won').length;
const med = (l) => { const a = l.map((s) => s.t).sort((x, y) => x - y); return Math.round(a[a.length >> 1]); };
const row = (name, bot, opt = {}) => { const l = games(bot, opt); console.log(`${name.padEnd(46)} ${String(won(l)).padStart(2)} von ${n} Siegen, Median ${med(l)} s`); };
const ALL = ['gold', 'marsh', 'clear', 'depot'];

console.log('Grundschranken');
row('guter Bot', 'gut'); row('nur Türme', 'tuerme'); row('nur Wirtschaft', 'wirt'); row('warten', 'warten');
console.log('\nBesondere Wahl: drei von vier, eine nie genommen');
for (const k of ALL) row(`ohne ${k}`, 'gut', { special: ALL.filter((x) => x !== k), ban: [k] });
console.log('\nBesondere Wahl: diese zuerst, die anderen nach Stärke');
for (const k of ALL) row(`zuerst ${k}`, 'gut', { special: [k, ...['clear', 'gold', 'depot', 'marsh'].filter((x) => x !== k)] });
console.log('\nTurm-Standorte');
row('alle Plätze erlaubt (Bot meidet den Weg leicht)', 'gut'); row('Plätze am Weg verboten', 'gut', { risk: false }); row('Weg ohne Abschlag', 'gut', { riskWeight: 1 }); row('Weg bevorzugt', 'gut', { riskWeight: 1.3 });
row('nur Hügel', 'gut', { flat: false }); row('nur flaches Land', 'gut', { hills: false });
console.log('\nErtragsorte: nur dieser eine');
row('keiner', 'gut', { yards: [] }); for (const y of ['mill', 'saw', 'mine']) row(y, 'gut', { yards: [y] });
