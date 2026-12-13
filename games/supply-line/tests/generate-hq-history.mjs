// Recreate actual HQ IV/V upgrades using the repository's save-v31 game code.
// Run at the repository root; checked-in output keeps the test independent of Git.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const commit = 'e659f8aaeef4ed0d3e8bd4981f503bd6fc9ae50f';
const dir = mkdtempSync(resolve('games/supply-line/tests/.hq-history-'));
try {
  const archive = execFileSync('git', ['archive', commit, 'games/supply-line/src'], { maxBuffer: 20 * 1024 * 1024 });
  execFileSync('tar', ['-x', '-C', dir], { input: archive });
  const runner = join(dir, 'create.mjs');
  writeFileSync(runner, `import { createState, step } from './games/supply-line/src/sim/state.js';
import { applyAction } from './games/supply-line/src/sim/actions.js';
import { waveCount } from './games/supply-line/src/sim/waves.js';
const state = createState(17, 'kohlental', 'normal', 'campaign');
state.gold = 10000; state.endless = true; state.wave = waveCount(state) + 15;
state.tech.depot2 = true; state.tech.depot3 = true;
const hq = state.buildings.find(b => b.type === 'hq');
hq.store.bolts = 37;
const stages = [];
for (let level = 2; level <= 5; level++) {
  const result = applyAction(state, { type: 'upgradeDepot', id: hq.id });
  if (!result.ok || hq.level !== level) throw new Error('HQ upgrade failed: ' + JSON.stringify(result));
  if (level >= 4) {
    for (let tick = 0; tick < 20; tick++) step(state, 0.05);
    stages.push(structuredClone(state));
  }
}
process.stdout.write(JSON.stringify(stages));
`);
  const stages = JSON.parse(execFileSync(process.execPath, [runner], { encoding: 'utf8' }));
  writeFileSync('games/supply-line/tests/historical-hq.json', JSON.stringify({ commit, stages }) + '\n');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
