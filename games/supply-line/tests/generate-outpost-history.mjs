// Recreate outpost play using the original save-v22 implementation of the map.
// The checked-in fixture makes the test independent of Git at test time.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const commit = 'afe3acfc390941067dcb5711c53d2e58b34f0d51';
const dir = mkdtempSync(resolve('games/supply-line/tests/.outpost-history-'));
try {
  const archive = execFileSync('git', ['archive', commit, 'games/supply-line/src'], { maxBuffer: 20 * 1024 * 1024 });
  execFileSync('tar', ['-x', '-C', dir], { input: archive });
  const runner = join(dir, 'create.mjs');
  writeFileSync(runner, `import { createState, step } from './games/supply-line/src/sim/state.js';
import { applyAction } from './games/supply-line/src/sim/actions.js';
const state = createState(17, 'vorposten', 'normal', 'campaign');
state.gold = 1500;
for (const [building, col, row] of [['sawmill', 25, 9], ['crossbow', 21, 10]]) {
  const result = applyAction(state, { type: 'build', building, col, row });
  if (!result.ok) throw new Error('Historical build failed: ' + JSON.stringify(result));
}
const samples = [];
for (let tick = 0; tick < 800; tick++) {
  step(state, 0.05);
  if ((samples.length === 0 && state.carriers.length) || tick === 799) samples.push(structuredClone(state));
}
const outpost = state.buildings.find(b => b.outpost);
if (!outpost || !(outpost.store.wood > 0) || samples.length !== 2) throw new Error('Historical deliveries or stock are missing');
process.stdout.write(JSON.stringify(samples));
`);
  const samples = JSON.parse(execFileSync(process.execPath, [runner], { encoding: 'utf8' }));
  writeFileSync('games/supply-line/tests/historical-outpost.json', JSON.stringify({ commit, samples }) + '\n');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
