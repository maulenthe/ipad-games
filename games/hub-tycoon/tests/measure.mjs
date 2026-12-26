// Balance table: node games/hub-tycoon/tests/measure.mjs [seeds]   (64 seeds for a comparison; 32 scatter by ± 3 wins)
import { CONFIG } from '../src/config.js';
import { play, activeMove, noBuildMove, passiveMove } from './bots.js';

const seeds = Number(process.argv[2]) || 64;
const row = (level, name, move, every) => {
  const runs = Array.from({ length: seeds }, (_, i) => play(level.id, i + 1, move, { every }));
  const won = runs.filter((r) => r.state.over?.won);
  const stars = [1, 2, 3].map((n) => won.filter((r) => r.state.over.stars === n).length).join('/');
  const time = (list) => (list.length ? `${Math.round(Math.min(...list.map((r) => r.state.time)))}–${Math.round(Math.max(...list.map((r) => r.state.time)))} s` : '–');
  const lost = runs.filter((r) => !r.state.over?.won);
  console.log(`${level.id.padEnd(14)} ${name.padEnd(12)} gewonnen ${String(won.length).padStart(2)}/${seeds} · Sterne 1/2/3 ${stars.padEnd(9)} · Sieg nach ${time(won).padEnd(10)} · Niederlage nach ${time(lost).padEnd(10)} · rote Ringe je Partie ≥ ${Math.min(...runs.map((r) => r.rings))} · längste Ruhe ${Math.round(Math.max(...runs.map((r) => r.longestQuiet)))} s`);
};
for (const level of CONFIG.levels) {
  row(level, 'aktiv 2 s', activeMove, 2);
  row(level, 'aktiv 6 s', activeMove, 6);
  row(level, 'aktiv 10 s', activeMove, 10);
  if (level.build) row(level, 'ohne Ausbau', noBuildMove, 2);
  row(level, 'wartet', passiveMove, 2);
}
