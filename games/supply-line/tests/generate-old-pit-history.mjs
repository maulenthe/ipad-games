// Capture a progressed Ausgeschöpft match using the original save-v40 game code.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const commit = '598987a665c5bd7c34fc60a25a7a8a265ed6d765';
const dir = mkdtempSync(resolve('games/supply-line/tests/.old-pit-history-'));
try {
  const archive = execFileSync('git', ['archive', commit, 'games/supply-line/src'], { maxBuffer: 20 * 1024 * 1024 });
  execFileSync('tar', ['-x', '-C', dir], { input: archive });
  const runner = join(dir, 'create.mjs');
  writeFileSync(runner, `import { createState, step } from './games/supply-line/src/sim/state.js';
import { applyAction } from './games/supply-line/src/sim/actions.js';
const state = createState(17, 'ausgeschoepft', 'easy', 'campaign', ['fastEnemies']);
state.gold = 1500; state.lives = 100000;
for (const [building, col, row] of [['sawmill', 14, 7], ['boltshop', 14, 9]]) {
  const result = applyAction(state, { type: 'build', building, col, row });
  if (!result.ok) throw new Error('Historical build failed: ' + building + ' ' + JSON.stringify(result));
}
for (let tick = 0; tick < 40000 && !(state.phase === 'wave' && state.wave >= 4); tick++) {
  if (state.phase === 'build') applyAction(state, { type: 'startWave' });
  step(state, 0.05);
}
if (state.phase !== 'wave' || state.wave < 4) throw new Error('Historical match did not reach wave 4');
process.stdout.write(JSON.stringify(state));
`);
  const sample = JSON.parse(execFileSync(process.execPath, [runner], { encoding: 'utf8' }));
  writeFileSync('games/supply-line/tests/historical-old-pit.json', JSON.stringify({ commit, sample }) + '\n');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
