// Balance table: node games/hub-tycoon/tests/measure.mjs
import { CONFIG } from '../src/config.js';
import { play, activeMove, noBuildMove, passiveMove } from './bots.js';

for (const level of CONFIG.levels) for (const [name, move] of [['aktiv', activeMove], ['passiv', passiveMove], ...(level.build ? [['ohne Bau', noBuildMove]] : [])]) {
  console.log(level.id.padEnd(14), name.padEnd(7), Array.from({ length: Number(process.argv[2]) || 8 }, (_, i) => {
    const r = play(level.id, i + 1, move);
    return `${r.state.over?.won ? r.state.over.stars + '*' : 'x '} ${Math.round(r.state.time)}s ${r.state.delivered} R${r.rings} p${r.state.peak.toFixed(1)} q${Math.round(r.longestQuiet)} a${r.actions}`
      + (r.state.cash === null ? '' : ` €${Math.round(r.state.cash)}/${r.state.planes.length}`);
  }).join(' | '));
}
