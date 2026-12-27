// The first game of a new player (not a test): lives left with a good and a slow player. node games/railhold/tests/first.mjs [seeds]
import { play } from './bots.js';

const n = Number(process.argv[2] || 32);
for (const every of [5, 10]) {
  const l = Array.from({ length: n }, (_, i) => play('gut', (i + 1) * 7919, every, undefined, { first: true }));
  const won = l.filter((s) => s.phase === 'won'), gate = won.map((s) => s.gate).sort((a, b) => a - b), gold = won.map((s) => s.gold).sort((a, b) => a - b), at = (a, q) => Math.round(a[Math.floor(a.length * q)] ?? 0);
  console.log(`alle ${every} s: ${won.length} von ${n} Siegen · Leben 25/50/75 %: ${at(gate, 0.25)}/${at(gate, 0.5)}/${at(gate, 0.75)} · Gold am Ende ${at(gold, 0.5)} · verloren in Angriff ${l.filter((s) => s.phase === 'lost').map((s) => s.wave).sort((a, b) => a - b).join(' ')}`);
}
