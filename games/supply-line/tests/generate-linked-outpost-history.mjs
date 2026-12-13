// Build a connected Vorposten network with the original save-v22 game code.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const commit = 'afe3acfc390941067dcb5711c53d2e58b34f0d51';
const dir = mkdtempSync(resolve('games/supply-line/tests/.linked-outpost-history-'));
try {
  const archive = execFileSync('git', ['archive', commit, 'games/supply-line/src'], { maxBuffer: 20 * 1024 * 1024 });
  execFileSync('tar', ['-x', '-C', dir], { input: archive });
  const runner = join(dir, 'create.mjs');
  writeFileSync(runner, `import { createState, step } from './games/supply-line/src/sim/state.js';
import { applyAction } from './games/supply-line/src/sim/actions.js';
import { getNetwork } from './games/supply-line/src/sim/network.js';
const state = createState(17, 'vorposten', 'normal', 'campaign');
state.gold = 10000; state.lives = 100000;
for (const [building, col, row] of [
  ['depot', 9, 11], ['depot', 12, 11], ['depot', 15, 11], ['depot', 18, 11], ['depot', 21, 11],
  ['mine', 7, 14], ['colliery', 25, 13], ['smelter', 7, 11],
]) {
  const result = applyAction(state, { type: 'build', building, col, row });
  if (!result.ok) throw new Error('Historical build failed: ' + building + ' ' + JSON.stringify(result));
}
const hq = state.buildings.find(b => b.type === 'hq' && !b.outpost);
const outpost = state.buildings.find(b => b.outpost);
const smelter = state.buildings.find(b => b.type === 'smelter');
if (!getNetwork(state).route(hq.id, outpost.id)) throw new Error('Historical networks are not connected');
let sample = null;
for (let tick = 0; tick < 10000; tick++) {
  step(state, 0.05);
  const delivery = state.carriers.find(c => c.good === 'coal' && c.to === smelter.id && c.pts?.length >= 10 && c.d > 1);
  if (delivery) { sample = structuredClone(state); break; }
}
if (!sample) throw new Error('No coal delivery across the historical network');
process.stdout.write(JSON.stringify(sample));
`);
  const sample = JSON.parse(execFileSync(process.execPath, [runner], { encoding: 'utf8' }));
  writeFileSync('games/supply-line/tests/historical-linked-outpost.json', JSON.stringify({ commit, sample }) + '\n');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
