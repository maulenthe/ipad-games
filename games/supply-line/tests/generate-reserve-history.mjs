// Build a depleted field using historical save-v41 game code on Ausgeschöpft.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const commit = '5b394a76765b797a92ec8a8465907a61e2c25947';
const dir = mkdtempSync(resolve('games/supply-line/tests/.reserve-history-'));
try {
  const archive = execFileSync('git', ['archive', commit, 'games/supply-line/src'], { maxBuffer: 20 * 1024 * 1024 });
  execFileSync('tar', ['-x', '-C', dir], { input: archive });
  const runner = join(dir, 'create.mjs');
  writeFileSync(runner, `import { createState, step } from './games/supply-line/src/sim/state.js';
import { applyAction } from './games/supply-line/src/sim/actions.js';
import { fieldIndexAt } from './games/supply-line/src/sim/reserves.js';
import { getMap } from './games/supply-line/src/sim/map.js';
const state = createState(17, 'ausgeschoepft', 'normal', 'campaign');
state.gold = 1500; state.lives = 100000;
for (const [building, col, row] of [['sawmill', 13, 8], ['boltshop', 13, 11], ['crossbow', 15, 9], ['crossbow', 12, 7]]) {
  const result = applyAction(state, { type: 'build', building, col, row });
  if (!result.ok) throw new Error('Historical build failed: ' + building + ' ' + JSON.stringify(result));
}
const index = fieldIndexAt(getMap('ausgeschoepft'), 13, 8);
const initial = state.reserves[index];
let partial = null, empty = null;
for (let tick = 0; tick < 40000; tick++) {
  step(state, 0.05);
  if (!partial && state.reserves[index] < initial) partial = structuredClone(state);
  if (state.reserves[index] === 0) { empty = structuredClone(state); break; }
}
if (!partial || !empty) throw new Error('Historical field did not deplete');
process.stdout.write(JSON.stringify({ index, initial, partial, empty }));
`);
  const fixture = JSON.parse(execFileSync(process.execPath, [runner], { encoding: 'utf8' }));
  writeFileSync('games/supply-line/tests/historical-reserve.json', JSON.stringify({ commit, ...fixture }) + '\n');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
